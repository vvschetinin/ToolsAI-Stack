// Конфигурация API
const API_URL: string = "https://api.vschetinin.ru/api/chat";

// Интерфейс для ответа от API
interface ChatResponse {
  reply: string;
}

// Получение DOM-элементов с типизацией
const widget: HTMLElement | null = document.getElementById("chatbot-widget");
const windowEl: HTMLElement | null = document.getElementById("chatbot-window");
const buttonEl: HTMLElement | null = document.getElementById("chatbot-button");
const closeEl: HTMLElement | null = document.getElementById("chatbot-close");
const messagesEl: HTMLElement | null = document.getElementById("chatbot-messages");
const inputEl: HTMLInputElement | null = document.getElementById("chatbot-input") as HTMLInputElement;
const sendEl: HTMLButtonElement | null = document.getElementById("chatbot-send") as HTMLButtonElement;

// Проверка, что все элементы найдены
if (!widget || !windowEl || !buttonEl || !closeEl || !messagesEl || !inputEl || !sendEl) {
  console.error("Chatbot: не удалось найти необходимые DOM-элементы");
} else {
  // Создаём локальные константы для безопасной работы с типами
  const w = windowEl;
  const btn = buttonEl;
  const close = closeEl;
  const msgs = messagesEl;
  const input = inputEl;
  const send = sendEl;

  // Обработчик открытия/закрытия окна чата
  btn.addEventListener("click", (): void => {
    w.style.display = w.style.display === "flex" ? "none" : "flex";
    if (w.style.display === "flex") {
      input.focus();
    }
  });

  // Обработчик закрытия окна
  close.addEventListener("click", (): void => {
    w.style.display = "none";
  });

  // Функция отправки сообщения
  async function sendMessage(): Promise<void> {
    const text: string = input.value.trim();
    if (!text) return;

    addMessage(text, "user");
    input.value = "";
    send.disabled = true;

    const loadingId: string | null = addMessage("Печатает...", "bot", true);

    try {
      const response: Response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });

      if (loadingId) {
        const loadingElement: HTMLElement | null = document.getElementById(loadingId);
        if (loadingElement) loadingElement.remove();
      }

      if (!response.ok) {
        throw new Error("Ошибка сервера");
      }

      const data: ChatResponse = await response.json();
      addMessage(data.reply, "bot");
    } catch (error) {
      if (loadingId) {
        const loadingElement: HTMLElement | null = document.getElementById(loadingId);
        if (loadingElement) loadingElement.remove();
      }
      addMessage("Извините, произошла ошибка соединения. Попробуйте позже.", "bot");
      console.error("Chatbot error:", error);
    } finally {
      send.disabled = false;
      input.focus();
    }
  }

  // Функция добавления сообщения в чат
  function addMessage(text: string, sender: "user" | "bot", isLoading: boolean = false): string | null {
    const div: HTMLDivElement = document.createElement("div");
    div.className = `message ${sender}`;
    div.textContent = text;

    let messageId: string | null = null;
    if (isLoading) {
      messageId = "msg-" + Date.now().toString();
      div.id = messageId;
    }

    msgs.appendChild(div);
    msgs.scrollTop = msgs.scrollHeight;

    return messageId;
  }

  // Обработчики событий
  send.addEventListener("click", sendMessage);
  input.addEventListener("keypress", (e: KeyboardEvent): void => {
    if (e.key === "Enter") {
      sendMessage();
    }
  });
}
