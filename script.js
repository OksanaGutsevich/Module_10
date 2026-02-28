//10.3. SVG Задание 1
const btn = document.querySelector(".btn");
const clickOne = document.querySelector(".click_one");
const clickTwo = document.querySelector(".click_two");

btn.addEventListener("click", function () {
  clickOne.classList.toggle("hidden");
  clickTwo.classList.toggle("hidden");
  //Модуль 10. API браузера Задание 2
  const screenWidth = screen.width;
  const screenHeight = screen.height;
  const availWidth = screen.availWidth;
  const availHeight = screen.availHeight;

  alert(
    "Размеры экрана:\n" +
      "Ширина: " +
      screenWidth +
      " px\n" +
      "Высота: " +
      screenHeight +
      " px\n\n" +
      "Доступная область:\n" +
      "Ширина: " +
      availWidth +
      " px\n" +
      "Высота: " +
      availHeight +
      " px",
  );
});

//Модуль 10.6 WS
class ChatApp {
  constructor() {
    this.ws = null;
    this.init();
  }

  init() {
    this.messagesContainer = document.getElementById("messages");
    this.messageInput = document.getElementById("messageInput");
    this.sendButton = document.getElementById("sendButton");
    this.geoButton = document.getElementById("geoButton");

    this.setupEventListeners();
    this.connectWebSocket();
  }

  setupEventListeners() {
    // Отправка по кнопке
    this.sendButton.addEventListener("click", () => this.sendMessage());

    // Отправка геолокации
    this.geoButton.addEventListener("click", () => this.sendGeolocation());

    // Отправка по Enter
    this.messageInput.addEventListener("keypress", (e) => {
      if (e.key === "Enter") {
        this.sendMessage();
      }
    });
  }

  connectWebSocket() {
    try {
      this.ws = new WebSocket("wss://echo.websocket.org/");

      this.ws.onopen = () => {
        this.addSystemMessage("Соединение с сервером установлено");
        this.sendButton.disabled = false;
      };

      this.ws.onmessage = (event) => {
        const message = event.data;
        // Игнорируем эхо‑ответы на геолокацию (если они содержат JSON с типом geolocation)
        try {
          const parsed = JSON.parse(message);
          if (parsed.type === "geolocation") {
            return; // Не отображаем эхо‑ответ на геолокацию
          }
        } catch (e) {
          // Если сообщение не JSON, продолжаем обычную обработку
        }

        // Фильтруем служебные сообщения
        if (message.includes("Request served by")) {
          return;
        }

        // Если сообщение не служебное и не эхо геолокации, добавляем его в чат
        this.addServerMessage(message);
      };

      this.ws.onclose = () => {
        this.addSystemMessage("Соединение с сервером закрыто");
        this.sendButton.disabled = true;
      };

      this.ws.onerror = (error) => {
        console.error("WebSocket error:", error);
        this.addSystemMessage("Ошибка соединения с сервером");
      };
    } catch (error) {
      console.error("Error connecting to WebSocket:", error);
      this.addSystemMessage("Не удалось подключиться к серверу");
    }
  }

  sendMessage() {
    const message = this.messageInput.value.trim();

    if (!message) return;

    // Отображаем сообщение пользователя
    this.addUserMessage(message);

    // Отправляем на сервер
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(message);
    } else {
      this.addSystemMessage("Нет соединения с сервером");
    }

    // Очищаем поле ввода
    this.messageInput.value = "";
  }

  addUserMessage(text) {
    this.addMessage(text, "user-message");
  }

  addServerMessage(text) {
    this.addMessage(text, "server-message");
  }

  addSystemMessage(text) {
    const messageElement = document.createElement("div");
    messageElement.className = "message system-message";
    messageElement.textContent = text;
    messageElement.style.textAlign = "center";
    messageElement.style.color = "#666";
    this.messagesContainer.appendChild(messageElement);
    this.scrollToBottom();
  }

  addMessage(text, className) {
    const messageElement = document.createElement("div");
    messageElement.className = `message ${className}`;
    messageElement.textContent = text;
    this.messagesContainer.appendChild(messageElement);
    this.scrollToBottom();
  }

  scrollToBottom() {
    this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
  }

  addGeolocationMessage(latitude, longitude, url) {
    const messageElement = document.createElement("div");
    messageElement.className = "message user-message";

    // Создаём текстовый узел с описанием
    const textNode = document.createTextNode("Моя геолокация: ");
    messageElement.appendChild(textNode);

    // Создаём ссылку
    const link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener"; // безопасность при target="_blank"
    link.textContent = `Широта: ${latitude.toFixed(6)}, Долгота: ${longitude.toFixed(6)}`;
    link.title = "Показать на карте";
    link.style.color = "#1976d2";
    link.style.textDecoration = "underline";
    link.style.marginLeft = "5px";

    messageElement.appendChild(link);
    this.messagesContainer.appendChild(messageElement);
    this.scrollToBottom();
  }

  sendGeolocation() {
    if (!navigator.geolocation) {
      this.addSystemMessage("Геолокация не поддерживается вашим браузером");
      return;
    }

    this.addSystemMessage("Получение геолокации...");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        // Формируем URL с текущими координатами
        const geoUrl = `https://www.openstreetmap.org/#map=18/${latitude.toFixed(6)}/${longitude.toFixed(6)}`;

        // Отправляем данные на сервер
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
          this.ws.send(
            JSON.stringify({
              type: "geolocation",
              latitude: latitude,
              longitude: longitude,
              url: geoUrl,
            }),
          );
        } else {
          this.addSystemMessage("Нет соединения с сервером");
          return;
        }

        // Отображаем кликабельное сообщение с координатами и ссылкой
        this.addGeolocationMessage(latitude, longitude, geoUrl);
      },
      (error) => {
        let errorMessage = "Неизвестная ошибка";
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = "Доступ к геолокации запрещён";
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = "Геолокация недоступна";
            break;
          case error.TIMEOUT:
            errorMessage = "Превышено время ожидания геолокации";
            break;
        }
        this.addSystemMessage(`Ошибка геолокации: ${errorMessage}`);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      },
    );
  }
}

// Инициализация приложения при загрузке страницы
document.addEventListener("DOMContentLoaded", () => {
  new ChatApp();
});
