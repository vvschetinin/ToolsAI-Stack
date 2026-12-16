const API_URL = "https://api.vschetinin.ru/api/chat";

// =====================================================
// 1. ТИПЫ И ИНТЕРФЕЙСЫ
// =====================================================

type ChatRole = "user" | "assistant";

interface ChatMessage {
  role: ChatRole;
  content: string;
}

interface ChatApiRequest {
  message: string;
  session_id: string;
  history: ChatMessage[];
}

interface ChatApiResponse {
  reply: string;
}

// =====================================================
// 2. ИДЕНТИФИКАЦИЯ СЕССИИ
// =====================================================

// Генерация уникального ID сессии.

function generateSessionId(): string {
  const randomId = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? crypto.randomUUID() : Math.random().toString(36).slice(2, 11);

  return "session-" + randomId;
}

// Получение ранее сохранённого ID сессии.

const storedSessionId = localStorage.getItem("chatbot_session_id");

// Исправление TS2322:
// sessionId гарантированно имеет тип string.

const sessionId: string = storedSessionId || generateSessionId();

// Сохраняем новый ID, если ранее он отсутствовал.

if (!storedSessionId) {
  localStorage.setItem("chatbot_session_id", sessionId);
}

// =====================================================
// 3. ИСТОРИЯ ДИАЛОГА
// =====================================================

let conversationHistory: ChatMessage[] = [];

// =====================================================
// 4. ПОЛУЧЕНИЕ DOM-ЭЛЕМЕНТОВ
// =====================================================

const widget = document.getElementById("chatbot-widget");
const windowEl = document.getElementById("chatbot-window");
const buttonEl = document.getElementById("chatbot-button");
const closeEl = document.getElementById("chatbot-close");
const messagesEl = document.getElementById("chatbot-messages");
const inputEl = document.getElementById("chatbot-input");
const sendEl = document.getElementById("chatbot-send");

// Проверка наличия необходимых элементов.

if (
  !widget ||
  !windowEl ||
  !buttonEl ||
  !closeEl ||
  !messagesEl ||
  !(inputEl instanceof HTMLInputElement || inputEl instanceof HTMLTextAreaElement) ||
  !(sendEl instanceof HTMLButtonElement)
) {
  console.error("Chatbot: не удалось найти необходимые DOM-элементы");
} else {
  const btn = buttonEl;
  const close = closeEl;
  const msgs = messagesEl;
  const input = inputEl;
  const send = sendEl;

  // Защита от одновременной отправки нескольких запросов.

  let isSending = false;

  // Счётчик идентификаторов сообщений.

  let messageCounter = 0;

  // =====================================================
  // 5. ОТКРЫТИЕ И ЗАКРЫТИЕ ОКНА ЧАТА
  // =====================================================

  // Обработчик открытия окна чата.

  btn.addEventListener("click", () => {
    widget.classList.add("is-open");

    btn.setAttribute("aria-expanded", "true");

    input.focus();
  });

  // Обработчик закрытия окна.

  close.addEventListener("click", () => {
    widget.classList.remove("is-open");

    btn.setAttribute("aria-expanded", "false");

    // Возвращаем фокус на кнопку открытия чата.

    btn.focus();
  });

  // =====================================================
  // 6. MARKDOWN-РЕНДЕРЕР
  // =====================================================

  function renderMarkdown(text: string): string {
    // 1. Экранирование HTML для защиты от XSS.

    let html = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");

    // 2. Жирный текст: **текст** -> <strong>текст</strong>

    html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");

    // 3. Курсив: *текст* -> <em>текст</em>

    html = html.replace(/\*(.+?)\*/g, "<em>$1</em>");

    // 4. Переносы строк.

    html = html.replace(/\n/g, "<br>");

    // 5. Обработка маркированных списков.

    const lines = html.split("<br>");
    let inList = false;

    const processedLines: string[] = [];

    for (const line of lines) {
      if (line.trim().startsWith("- ")) {
        if (!inList) {
          processedLines.push("<ul>");
          inList = true;
        }

        processedLines.push("<li>" + line.trim().substring(2) + "</li>");
      } else {
        if (inList) {
          processedLines.push("</ul>");
          inList = false;
        }

        processedLines.push(line);
      }
    }

    if (inList) {
      processedLines.push("</ul>");
    }

    return processedLines.join("<br>");
  }

  // =====================================================
  // 7. ДОБАВЛЕНИЕ СООБЩЕНИЙ В ЧАТ
  // =====================================================

  function addMessage(text: string, sender: "user" | "bot", isLoading: boolean = false): string | null {
    const div = document.createElement("div");

    div.className = `message ${sender}`;

    if (isLoading) {
      messageCounter++;
      div.id = `chatbot-message-${messageCounter}`;
      div.textContent = text;
    } else {
      // Безопасный рендеринг Markdown.

      div.innerHTML = renderMarkdown(text);
    }

    msgs.appendChild(div);

    // Автоматическая прокрутка к последнему сообщению.

    msgs.scrollTop = msgs.scrollHeight;

    return isLoading ? div.id : null;
  }

  // =====================================================
  // 8. ПРОВЕРКА ОТВЕТА API
  // =====================================================

  function isChatApiResponse(data: unknown): data is ChatApiResponse {
    return typeof data === "object" && data !== null && "reply" in data && typeof data.reply === "string";
  }

  // =====================================================
  // 9. ОТПРАВКА СООБЩЕНИЯ
  // =====================================================

  async function sendMessage(): Promise<void> {
    const text = input.value.trim();

    if (!text || isSending) {
      return;
    }

    isSending = true;

    addMessage(text, "user");

    input.value = "";
    send.disabled = true;

    const loadingId = addMessage("Печатает...", "bot", true);

    try {
      // Добавляем сообщение пользователя в историю.

      conversationHistory.push({
        role: "user",
        content: text,
      });

      // Формируем запрос к API.

      const requestData: ChatApiRequest = {
        message: text,
        session_id: sessionId,
        history: conversationHistory.slice(-4),
      };

      // Отправляем запрос.

      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestData),
      });

      // Удаляем индикатор загрузки.

      const loadingElement = loadingId ? document.getElementById(loadingId) : null;

      if (loadingElement) {
        loadingElement.remove();
      }

      // Обработка ограничения количества запросов.

      if (response.status === 429) {
        addMessage("Превышен лимит запросов. Пожалуйста, подождите минуту и попробуйте снова.", "bot");

        return;
      }

      // Обработка остальных HTTP-ошибок.

      if (!response.ok) {
        throw new Error(`Ошибка сервера: HTTP ${response.status}`);
      }

      // Получаем ответ API.

      const data: unknown = await response.json();

      // Проверяем структуру ответа.

      if (!isChatApiResponse(data)) {
        throw new Error("Некорректный формат ответа сервера");
      }

      // Добавляем ответ бота в историю диалога.

      conversationHistory.push({
        role: "assistant",
        content: data.reply,
      });

      // Выводим ответ в чат.

      addMessage(data.reply, "bot");
    } catch (error: unknown) {
      // Удаляем индикатор загрузки при ошибке.

      const loadingElement = loadingId ? document.getElementById(loadingId) : null;

      if (loadingElement) {
        loadingElement.remove();
      }

      addMessage("Извините, произошла ошибка соединения. Попробуйте позже.", "bot");

      console.error("Chatbot error:", error);
    } finally {
      // Восстанавливаем возможность отправки сообщений.

      isSending = false;
      send.disabled = false;
      input.focus();
    }
  }

  // =====================================================
  // 10. ОБРАБОТЧИКИ СОБЫТИЙ
  // =====================================================

  // Отправка сообщения кнопкой.

  send.addEventListener("click", () => {
    void sendMessage();
  });

  // Исправление TS2345:
  // Обработчик принимает Event, затем получает KeyboardEvent.

  const handleKeyDown = (e: Event): void => {
    const keyboardEvent = e as KeyboardEvent;

    if (keyboardEvent.key === "Enter" && !keyboardEvent.shiftKey) {
      keyboardEvent.preventDefault();
      void sendMessage();
    }
  };

  input.addEventListener("keydown", handleKeyDown);
}
