// Определение базового URL для запросов к API.
// Если открываем файл локально (file:), стучимся на локальный сервер (localhost:3000), 
// иначе используем относительный путь для запросов (когда фронт и бэк на одном домене).
const API_BASE = window.location.protocol === 'file:' ? 'http://localhost:3000' : '';

// Глобальные переменные состояния приложения
let lessons = [];      // Массив для хранения всех занятий, полученных с сервера
let isEditing = false; // Флаг, указывающий, находимся ли мы в режиме редактирования карточки
let editingId = null;  // ID занятия, которое сейчас редактируется

// Получение ссылок на DOM-элементы интерфейса доски и экранов загрузки
const boardLayout = document.getElementById('board-layout');
const loadingMessage = document.getElementById('loading');

// Колонки для разных статусов занятий
const cardsScheduled = document.getElementById('cards-scheduled');
const cardsCompleted = document.getElementById('cards-completed');
const cardsCancelled = document.getElementById('cards-cancelled');

// Счетчики количества занятий в каждой колонке
const countScheduled = document.getElementById('count-scheduled');
const countCompleted = document.getElementById('count-completed');
const countCancelled = document.getElementById('count-cancelled');

// Элементы модального окна (формы добавления/редактирования)
const formModal = document.getElementById('form-modal');
const btnOpenAdd = document.getElementById('btn-open-add');
const btnCloseModal = document.getElementById('btn-close-modal');
const btnCancelModal = document.getElementById('btn-cancel-modal');

// Элементы самой формы и ее полей
const lessonForm = document.getElementById('lesson-form');
const formHeading = document.getElementById('form-heading');
const submitBtn = document.getElementById('submit-btn');

// Поля ввода внутри формы
const lessonIdInput = document.getElementById('lesson-id');
const lessonTitleInput = document.getElementById('lesson-title');
const lessonTypeInput = document.getElementById('lesson-type');
const lessonTeacherInput = document.getElementById('lesson-teacher');
const lessonRoomInput = document.getElementById('lesson-room');
const lessonDateInput = document.getElementById('lesson-date');
const lessonTimeInput = document.getElementById('lesson-time');
const lessonStatusInput = document.getElementById('lesson-status');

// Элементы фильтрации на главной странице
const filterType = document.getElementById('filter-type');
const filterWeekday = document.getElementById('filter-weekday');

// Точка входа: событие срабатывает, когда HTML-документ полностью загружен и распарсен
document.addEventListener('DOMContentLoaded', () => {
  fetchLessons(); // Запрашиваем данные с сервера
  setupEvents();  // Навешиваем обработчики событий на кнопки и формы
});

// Асинхронная функция для получения списка всех занятий с бэкенда (GET запрос)
async function fetchLessons() {
  showLoading(true); // Показываем индикатор загрузки
  try {
    const response = await fetch(`${API_BASE}/api/schedule`);
    if (!response.ok) throw new Error('Не удалось загрузить данные расписания');
    lessons = await response.json(); // Сохраняем полученные данные в глобальный массив
    renderBoard(); // Отрисовываем доску с полученными данными
  } catch (error) {
    console.error(error);
    alert('Ошибка при соединении с сервером. Проверьте запуск backend.');
  } finally {
    showLoading(false); // Прячем индикатор загрузки в любом случае (успех или ошибка)
  }
}

// Функция для создания нового занятия (POST запрос)
async function createLesson(lessonData) {
  try {
    const response = await fetch(`${API_BASE}/api/schedule`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(lessonData) // Отправляем данные в формате JSON
    });
    if (!response.ok) throw new Error('Ошибка при сохранении занятия');
    const newLesson = await response.json();
    lessons.push(newLesson); // Добавляем созданное сервером занятие (с новым ID) в наш массив
    renderBoard(); // Обновляем доску
    closeModalWindow(); // Закрываем модальное окно
  } catch (error) {
    console.error(error);
    alert('Не удалось добавить занятие в расписание.');
  }
}

// Функция для обновления существующего занятия (PUT запрос)
async function updateLesson(id, updatedData) {
  try {
    const response = await fetch(`${API_BASE}/api/schedule/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedData)
    });
    if (!response.ok) throw new Error('Ошибка при обновлении занятия');
    const updated = await response.json();
    
    // Находим индекс обновленного занятия в локальном массиве и заменяем его
    const idx = lessons.findIndex(l => l.id === id);
    if (idx !== -1) {
      lessons[idx] = updated;
    }
    
    renderBoard(); // Перерисовываем интерфейс с новыми данными
    closeModalWindow(); // Закрываем форму
  } catch (error) {
    console.error(error);
    alert('Не удалось обновить занятие.');
  }
}

// Функция для удаления занятия (DELETE запрос)
async function deleteLesson(id) {
  // Запрашиваем подтверждение у пользователя перед удалением
  if (!confirm('Вы действительно хотите удалить это занятие из расписания?')) return;
  
  try {
    const response = await fetch(`${API_BASE}/api/schedule/${id}`, {
      method: 'DELETE'
    });
    if (!response.ok) throw new Error('Ошибка при удалении занятия');
    
    // Оставляем в массиве только те занятия, ID которых не совпадает с удаленным
    lessons = lessons.filter(l => l.id !== id);
    renderBoard(); // Обновляем доску
  } catch (error) {
    console.error(error);
    alert('Не удалось удалить занятие.');
  }
}

// Утилита для переключения видимости интерфейса и экрана загрузки
function showLoading(show) {
  if (show) {
    loadingMessage.classList.remove('hidden');
    boardLayout.classList.add('hidden');
  } else {
    loadingMessage.classList.add('hidden');
    boardLayout.classList.remove('hidden');
  }
}

// Функция для фильтрации массива занятий на основе выбранных пользователем параметров
function getFilteredLessons() {
  const selectedType = filterType.value;       // Значение фильтра "Тип занятия"
  const selectedWeekday = filterWeekday.value; // Значение фильтра "День недели"

  return lessons.filter(lesson => {
    // Проверка фильтра по типу (если не выбрано "Все")
    if (selectedType !== 'all' && lesson.type !== selectedType) {
      return false;
    }
    // Проверка фильтра по дню недели (если не выбрано "Все")
    if (selectedWeekday !== 'all') {
      const [year, month, day] = lesson.date.split('-').map(Number);
      const dateObj = new Date(year, month - 1, day);
      const weekday = dateObj.getDay(); // Получаем день недели (0 - воскресенье, 1 - понедельник и т.д.)
      if (String(weekday) !== selectedWeekday) {
        return false;
      }
    }
    return true; // Если занятие прошло все проверки, оставляем его
  });
}

// Главная функция отрисовки карточек на канбан-доске
function renderBoard() {
  // Очищаем содержимое всех колонок перед новой отрисовкой
  cardsScheduled.innerHTML = '';
  cardsCompleted.innerHTML = '';
  cardsCancelled.innerHTML = '';

  const filtered = getFilteredLessons(); // Получаем отфильтрованный список

  // Локальные переменные для подсчета карточек в колонках
  let countSch = 0;
  let countComp = 0;
  let countCanc = 0;

  // Сортировка карточек: сначала по дате, затем (если дата совпадает) по времени
  const sorted = filtered.sort((a, b) => {
    const dateComp = a.date.localeCompare(b.date);
    if (dateComp !== 0) return dateComp;
    return a.time.localeCompare(b.time);
  });

  // Перебираем отсортированные карточки и распределяем их по колонкам
  sorted.forEach(lesson => {
    const card = createCardElement(lesson); // Генерируем HTML карточки
    
    // В зависимости от статуса добавляем карточку в нужную колонку и увеличиваем счетчик
    if (lesson.status === 'scheduled') {
      cardsScheduled.appendChild(card);
      countSch++;
    } else if (lesson.status === 'completed') {
      cardsCompleted.appendChild(card);
      countComp++;
    } else if (lesson.status === 'cancelled') {
      cardsCancelled.appendChild(card);
      countCanc++;
    }
  });

  // Обновляем текст счетчиков в интерфейсе
  countScheduled.textContent = countSch;
  countCompleted.textContent = countComp;
  countCancelled.textContent = countCanc;
}

// Функция, генерирующая HTML-элемент (DOM-узел) для конкретного занятия
function createCardElement(lesson) {
  const card = document.createElement('div');
  card.className = 'lesson-card';

  // Словарь для перевода типов занятий на русский язык
  const typeLabels = {
    'Lecture': 'Лекция',
    'Practice': 'Практика',
    'Lab': 'Лаб. работа',
    'Exam': 'Экзамен',
    'Other': 'Другое'
  };
  const typeText = typeLabels[lesson.type] || lesson.type;

  // Формирование кнопок быстрых действий в зависимости от статуса карточки
  let actionButtons = '';
  if (lesson.status === 'scheduled') {
    // Если запланировано - можно завершить или отменить
    actionButtons = `
      <button class="btn-card" onclick="updateStatus(${lesson.id}, 'completed')">Завершить</button>
      <button class="btn-card" onclick="updateStatus(${lesson.id}, 'cancelled')">Отменить</button>
    `;
  } else {
    // Если уже завершено/отменено - можно только вернуть обратно в запланированные
    actionButtons = `
      <button class="btn-card" onclick="updateStatus(${lesson.id}, 'scheduled')">Восстановить</button>
    `;
  }

  const formattedDate = formatDate(lesson.date);

  // Сборка финального HTML-кода карточки. 
  // Используется escapeHTML для защиты от XSS-уязвимостей при выводе текста.
  card.innerHTML = `
    <div class="lesson-card-header">
      <h3 class="lesson-title">${escapeHTML(lesson.title)}</h3>
      <span class="badge-type">${typeText}</span>
    </div>
    
    <div class="lesson-details">
      <div class="detail-row"><span class="detail-label">Время:</span> ${escapeHTML(lesson.time)}</div>
      <div class="detail-row"><span class="detail-label">Дата:</span> ${formattedDate}</div>
      <div class="detail-row"><span class="detail-label">Место:</span> ${escapeHTML(lesson.room)}</div>
      <div class="detail-row"><span class="detail-label">Преподаватель:</span> ${escapeHTML(lesson.teacher)}</div>
    </div>
    
    <div class="card-actions">
      ${actionButtons}
      <button class="btn-card" onclick="startEdit(${lesson.id})">Ред.</button>
      <button class="btn-card btn-card-danger" onclick="deleteLesson(${lesson.id})">Удалить</button>
    </div>
  `;

  return card;
}

// Открытие модального окна (удаляем класс, скрывающий элемент)
function openModalWindow() {
  formModal.classList.remove('hidden');
}

// Закрытие модального окна и обязательная очистка формы после этого
function closeModalWindow() {
  formModal.classList.add('hidden');
  resetForm();
}

// Сброс состояния формы до значений по умолчанию (для создания нового занятия)
function resetForm() {
  isEditing = false; // Выключаем режим редактирования
  editingId = null;

  // Возвращаем заголовки и текст кнопок к состоянию создания
  formHeading.textContent = 'Добавить новое занятие';
  submitBtn.textContent = 'Добавить';

  lessonForm.reset(); // Очищаем все текстовые поля
  lessonIdInput.value = '';

  // Подставляем сегодняшнюю дату в поле даты по умолчанию
  const today = new Date().toISOString().split('T')[0];
  lessonDateInput.value = today;
}

// Подготовка формы к редактированию существующего занятия
function startEdit(id) {
  // Находим нужный объект в массиве
  const lesson = lessons.find(l => l.id === id);
  if (!lesson) return;

  isEditing = true; // Включаем режим редактирования
  editingId = id;

  // Меняем интерфейс формы
  formHeading.textContent = 'Редактировать занятие';
  submitBtn.textContent = 'Сохранить';

  // Заполняем поля формы текущими данными объекта
  lessonIdInput.value = lesson.id;
  lessonTitleInput.value = lesson.title;
  lessonTypeInput.value = lesson.type;
  lessonTeacherInput.value = lesson.teacher;
  lessonRoomInput.value = lesson.room;
  lessonDateInput.value = lesson.date;
  lessonTimeInput.value = lesson.time;
  lessonStatusInput.value = lesson.status;

  openModalWindow(); // Показываем заполненную форму пользователю
}

// Обработчик события отправки формы (submit)
function handleFormSubmit(e) {
  e.preventDefault(); // Останавливаем стандартную перезагрузку страницы браузером

  // Собираем данные из полей ввода в единый объект
  const lessonData = {
    title: lessonTitleInput.value.trim(),
    type: lessonTypeInput.value,
    teacher: lessonTeacherInput.value.trim(),
    room: lessonRoomInput.value.trim(),
    date: lessonDateInput.value,
    time: lessonTimeInput.value.trim(),
    status: lessonStatusInput.value,
    notes: '' // Заглушка, если в будущем появится поле для заметок
  };

  // Решаем, что делать с данными: обновить существующее или создать новое
  if (isEditing) {
    updateLesson(editingId, lessonData);
  } else {
    createLesson(lessonData);
  }
}

// Функция-шорткат для быстрого изменения статуса карточки (перемещения между колонками)
function updateStatus(id, newStatus) {
  const lesson = lessons.find(l => l.id === id);
  if (!lesson) return;
  
  // Вызываем функцию обновления, передавая только то поле, которое нужно изменить
  updateLesson(id, { status: newStatus });
}

// Утилита для красивого форматирования даты (например, "2023-10-15" -> "15 октября 2023 г.")
function formatDate(dateStr) {
  try {
    const [year, month, day] = dateStr.split('-').map(Number);
    const dateObj = new Date(year, month - 1, day);
    const options = { day: 'numeric', month: 'long', year: 'numeric' };
    return dateObj.toLocaleDateString('ru-RU', options);
  } catch (e) {
    return dateStr; // Если что-то пошло не так, возвращаем исходную строку
  }
}

// Утилита для защиты от XSS-атак (преобразование спецсимволов HTML в их безопасные коды)
function escapeHTML(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Централизованная функция для привязки всех обработчиков событий к DOM-элементам
function setupEvents() {
  // Кнопка открытия формы для добавления
  btnOpenAdd.addEventListener('click', () => {
    resetForm();
    openModalWindow();
  });
  
  // Кнопки закрытия и отмены в модальном окне
  btnCloseModal.addEventListener('click', closeModalWindow);
  btnCancelModal.addEventListener('click', closeModalWindow);

  // Закрытие модального окна при клике по темному фону вокруг него
  formModal.addEventListener('click', (e) => {
    if (e.target === formModal) {
      closeModalWindow();
    }
  });

  // Отправка формы
  lessonForm.addEventListener('submit', handleFormSubmit);

  // Моментальная перерисовка доски при изменении значений фильтров
  filterType.addEventListener('change', renderBoard);
  filterWeekday.addEventListener('change', renderBoard);
}

// Экспорт функций в глобальный объект window.
// Это необходимо, так как в функции createCardElement кнопки создаются строкой HTML, 
// где используются inline-обработчики вроде onclick="startEdit(id)". 
// Браузер ищет эти функции глобально.
window.startEdit = startEdit;
window.updateStatus = updateStatus;
window.deleteLesson = deleteLesson;