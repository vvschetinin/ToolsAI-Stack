export function initServiceToggle(containerSelector: string = ".services-item.width-none"): void {
  const containers = document.querySelectorAll(containerSelector);

  containers.forEach((container) => {
    const content = container.querySelector(".content") as HTMLElement;
    const toggleBtn = container.querySelector(".toggle-btn") as HTMLAnchorElement;

    if (!content || !toggleBtn) return;

    const h3 = content.querySelector("h3");
    const paragraphs = content.querySelectorAll("p");

    // Настройка длины зоны затухания (в пикселях).
    // 90px обычно достаточно, чтобы заголовок 2-го абзаца был четким,
    // а текст под ним плавно растворялся.
    const FADE_LENGTH = 90;

    // Функция применения свернутого состояния
    const applyCollapsedState = () => {
      const h3Height = h3?.offsetHeight || 0;
      const p1Height = paragraphs[0]?.offsetHeight || 0;
      const p2Height = paragraphs[1]?.offsetHeight || 0;

      // Точка, где заканчивается 1-й абзац и начинается 2-й
      const fadeStart = h3Height + p1Height;

      // 1. Динамическая маска: полностью видимый до конца 1-го абзаца, затем плавное исчезновение
      const maskValue = `linear-gradient(to bottom, black 0px, black ${fadeStart}px, transparent ${fadeStart + FADE_LENGTH}px)`;
      content.style.webkitMaskImage = maskValue;
      content.style.maskImage = maskValue;

      // 2. Расчет высоты блока: даем увидеть заголовок 2-го абзаца и ~40% его текста + отступ
      const targetMaxHeight = fadeStart + p2Height * 0.45 + 25;
      content.style.maxHeight = `${targetMaxHeight}px`;
    };

    let isExpanded = false;

    // Проверка: если контент и так короткий, скрываем кнопку и не сворачиваем
    const totalContentHeight = content.scrollHeight;
    const minRequiredHeight = (h3?.offsetHeight || 0) + (paragraphs[0]?.offsetHeight || 0) + 60;

    if (totalContentHeight <= minRequiredHeight) {
      toggleBtn.style.display = "none";
      content.style.maxHeight = "none";
      content.style.webkitMaskImage = "none";
      content.style.maskImage = "none";
      return; // Прерываем инициализацию для этого блока
    }

    // Начальная инициализация
    content.classList.add("is-collapsed");
    applyCollapsedState();

    // Обработчик клика
    toggleBtn.addEventListener("click", (e: Event) => {
      e.preventDefault();

      if (!isExpanded) {
        // Разворачиваем
        content.style.maxHeight = `${content.scrollHeight}px`;
        content.classList.remove("is-collapsed");
        content.classList.add("is-expanded");
        toggleBtn.textContent = "Свернуть";
        isExpanded = true;
      } else {
        // Сворачиваем
        content.classList.remove("is-expanded");
        content.classList.add("is-collapsed");
        applyCollapsedState(); // Пересчитываем и применяем маску
        toggleBtn.textContent = "Показать больше";
        isExpanded = false;
      }
    });

    // Обработка изменения размера окна (ресайз)
    let resizeTimeout: ReturnType<typeof setTimeout>;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(() => {
        if (!isExpanded) {
          // Временно отключаем анимацию для мгновенного пересчета без "дергания"
          content.style.transition = "none";
          applyCollapsedState();

          // Возвращаем анимацию
          requestAnimationFrame(() => {
            content.style.transition = "max-height 0.5s cubic-bezier(0.4, 0, 0.2, 1)";
          });
        }
      }, 150);
    });
  });
}

// Безопасный вызов
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => initServiceToggle());
} else {
  initServiceToggle();
}

/**
 * Инициализация раскрытия/сворачивания подсказки для кнопки чат-бота
 */
export function initBotHintToggle(): void {
  const botButtons = document.querySelectorAll<HTMLElement>(".find-btn.openbot");

  botButtons.forEach((btn) => {
    const hint = btn.querySelector<HTMLElement>(".addbot");
    if (!hint) return;

    let isOpen = false;

    // Обработчик клика по всей кнопке (включая вложенный текст подсказки)
    btn.addEventListener("click", (e: Event) => {
      e.preventDefault();

      if (!isOpen) {
        // Раскрытие: вычисляем реальную высоту содержимого
        hint.style.maxHeight = `${hint.scrollHeight}px`;
        btn.classList.add("is-open");
        isOpen = true;
      } else {
        // Сворачивание: возвращаем max-height в 0
        hint.style.maxHeight = "0px";
        btn.classList.remove("is-open");
        isOpen = false;
      }
    });

    // Обработка ресайза окна — пересчитываем высоту, если блок открыт
    let resizeTimeout: ReturnType<typeof setTimeout>;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(() => {
        if (isOpen) {
          // Отключаем transition на момент пересчета, чтобы не было "прыжка"
          hint.style.transition = "none";
          hint.style.maxHeight = `${hint.scrollHeight}px`;

          requestAnimationFrame(() => {
            hint.style.transition = "";
          });
        }
      }, 150);
    });
  });
}

// Безопасный вызов после загрузки DOM
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => initBotHintToggle());
} else {
  initBotHintToggle();
}
