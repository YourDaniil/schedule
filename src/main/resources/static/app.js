const API_BASE = window.location.protocol === 'file:' ? 'http://localhost:3000' : '';

let lessons = [];
let isEditing = false;
let editingId = null;

const boardLayout = document.getElementById('board-layout');
const loadingMessage = document.getElementById('loading');
const cardsScheduled = document.getElementById('cards-scheduled');
const cardsCompleted = document.getElementById('cards-completed');
const cardsCancelled = document.getElementById('cards-cancelled');

const countScheduled = document.getElementById('count-scheduled');
const countCompleted = document.getElementById('count-completed');
const countCancelled = document.getElementById('count-cancelled');

const formModal = document.getElementById('form-modal');
const btnOpenAdd = document.getElementById('btn-open-add');
const btnCloseModal = document.getElementById('btn-close-modal');
const btnCancelModal = document.getElementById('btn-cancel-modal');

const lessonForm = document.getElementById('lesson-form');
const formHeading = document.getElementById('form-heading');
const submitBtn = document.getElementById('submit-btn');

const lessonIdInput = document.getElementById('lesson-id');
const lessonTitleInput = document.getElementById('lesson-title');
const lessonTypeInput = document.getElementById('lesson-type');
const lessonTeacherInput = document.getElementById('lesson-teacher');
const lessonRoomInput = document.getElementById('lesson-room');
const lessonDateInput = document.getElementById('lesson-date');
const lessonTimeInput = document.getElementById('lesson-time');

const lessonStatusInput = document.getElementById('lesson-status');

const filterType = document.getElementById('filter-type');
const filterWeekday = document.getElementById('filter-weekday');


document.addEventListener('DOMContentLoaded', () => {

  fetchLessons();

  setupEvents();
});

async function fetchLessons() {
  showLoading(true);
  try {
    const response = await fetch(`${API_BASE}/api/schedule`);
    if (!response.ok) throw new Error('Не удалось загрузить данные расписания');
    lessons = await response.json();
    renderBoard();
  } catch (error) {
    console.error(error);
    alert('Ошибка при соединении с сервером. Проверьте запуск backend.');
  } finally {
    showLoading(false);
  }
}

async function createLesson(lessonData) {
  try {
    const response = await fetch(`${API_BASE}/api/schedule`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(lessonData)
    });
    if (!response.ok) throw new Error('Ошибка при сохранении занятия');
    const newLesson = await response.json();
    lessons.push(newLesson);
    renderBoard();
    closeModalWindow();
  } catch (error) {
    console.error(error);
    alert('Не удалось добавить занятие в расписание.');
  }
}

async function updateLesson(id, updatedData) {
  try {
    const response = await fetch(`${API_BASE}/api/schedule/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedData)
    });
    if (!response.ok) throw new Error('Ошибка при обновлении занятия');
    const updated = await response.json();
    
    const idx = lessons.findIndex(l => l.id === id);
    if (idx !== -1) {
      lessons[idx] = updated;
    }
    
    renderBoard();
    closeModalWindow();
  } catch (error) {
    console.error(error);
    alert('Не удалось обновить занятие.');
  }
}

async function deleteLesson(id) {
  if (!confirm('Вы действительно хотите удалить это занятие из расписания?')) return;
  
  try {
    const response = await fetch(`${API_BASE}/api/schedule/${id}`, {
      method: 'DELETE'
    });
    if (!response.ok) throw new Error('Ошибка при удалении занятия');
    
    lessons = lessons.filter(l => l.id !== id);
    renderBoard();
  } catch (error) {
    console.error(error);
    alert('Не удалось удалить занятие.');
  }
}

function showLoading(show) {
  if (show) {
    loadingMessage.classList.remove('hidden');
    boardLayout.classList.add('hidden');
  } else {
    loadingMessage.classList.add('hidden');
    boardLayout.classList.remove('hidden');
  }
}

function getFilteredLessons() {
  const selectedType = filterType.value;
  const selectedWeekday = filterWeekday.value;

  return lessons.filter(lesson => {
    // Фильтр по типу
    if (selectedType !== 'all' && lesson.type !== selectedType) {
      return false;
    }
    // Фильтр по дню недели
    if (selectedWeekday !== 'all') {
      const [year, month, day] = lesson.date.split('-').map(Number);
      const dateObj = new Date(year, month - 1, day);
      const weekday = dateObj.getDay(); // 0 - воскресенье, 1 - понедельник...
      if (String(weekday) !== selectedWeekday) {
        return false;
      }
    }
    return true;
  });
}

function renderBoard() {
  cardsScheduled.innerHTML = '';
  cardsCompleted.innerHTML = '';
  cardsCancelled.innerHTML = '';

  const filtered = getFilteredLessons();

  let countSch = 0;
  let countComp = 0;
  let countCanc = 0;

  const sorted = filtered.sort((a, b) => {
    const dateComp = a.date.localeCompare(b.date);
    if (dateComp !== 0) return dateComp;
    return a.time.localeCompare(b.time);
  });

  sorted.forEach(lesson => {
    const card = createCardElement(lesson);
    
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

  countScheduled.textContent = countSch;
  countCompleted.textContent = countComp;
  countCancelled.textContent = countCanc;
}

function createCardElement(lesson) {
  const card = document.createElement('div');
  card.className = 'lesson-card';

  const typeLabels = {
    'Lecture': 'Лекция',
    'Practice': 'Практика',
    'Lab': 'Лаб. работа',
    'Exam': 'Экзамен',
    'Other': 'Другое'
  };
  const typeText = typeLabels[lesson.type] || lesson.type;

  // Формирование кнопок в зависимости от колонки (статуса)
  let actionButtons = '';
  if (lesson.status === 'scheduled') {
    actionButtons = `
      <button class="btn-card" onclick="updateStatus(${lesson.id}, 'completed')">Завершить</button>
      <button class="btn-card" onclick="updateStatus(${lesson.id}, 'cancelled')">Отменить</button>
    `;
  } else {
    actionButtons = `
      <button class="btn-card" onclick="updateStatus(${lesson.id}, 'scheduled')">Восстановить</button>
    `;
  }

  const formattedDate = formatDate(lesson.date);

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

function openModalWindow() {
  formModal.classList.remove('hidden');
}

function closeModalWindow() {
  formModal.classList.add('hidden');
  resetForm();
}

function resetForm() {
  isEditing = false;
  editingId = null;

  formHeading.textContent = 'Добавить новое занятие';
  submitBtn.textContent = 'Добавить';

  lessonForm.reset();
  lessonIdInput.value = '';

  const today = new Date().toISOString().split('T')[0];
  lessonDateInput.value = today;
}

function startEdit(id) {
  const lesson = lessons.find(l => l.id === id);
  if (!lesson) return;

  isEditing = true;
  editingId = id;

  formHeading.textContent = 'Редактировать занятие';
  submitBtn.textContent = 'Сохранить';

  lessonIdInput.value = lesson.id;
  lessonTitleInput.value = lesson.title;
  lessonTypeInput.value = lesson.type;
  lessonTeacherInput.value = lesson.teacher;
  lessonRoomInput.value = lesson.room;
  lessonDateInput.value = lesson.date;
  lessonTimeInput.value = lesson.time;
  lessonStatusInput.value = lesson.status;

  openModalWindow();
}

function handleFormSubmit(e) {
  e.preventDefault();

  const lessonData = {
    title: lessonTitleInput.value.trim(),
    type: lessonTypeInput.value,
    teacher: lessonTeacherInput.value.trim(),
    room: lessonRoomInput.value.trim(),
    date: lessonDateInput.value,
    time: lessonTimeInput.value.trim(),
    status: lessonStatusInput.value,
    notes: ''
  };

  if (isEditing) {
    updateLesson(editingId, lessonData);
  } else {
    createLesson(lessonData);
  }
}

function updateStatus(id, newStatus) {
  const lesson = lessons.find(l => l.id === id);
  if (!lesson) return;
  
  updateLesson(id, { status: newStatus });
}

function formatDate(dateStr) {
  try {
    const [year, month, day] = dateStr.split('-').map(Number);
    const dateObj = new Date(year, month - 1, day);
    const options = { day: 'numeric', month: 'long', year: 'numeric' };
    return dateObj.toLocaleDateString('ru-RU', options);
  } catch (e) {
    return dateStr;
  }
}

function escapeHTML(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function setupEvents() {
  btnOpenAdd.addEventListener('click', () => {
    resetForm();
    openModalWindow();
  });
  
  btnCloseModal.addEventListener('click', closeModalWindow);
  btnCancelModal.addEventListener('click', closeModalWindow);

  formModal.addEventListener('click', (e) => {
    if (e.target === formModal) {
      closeModalWindow();
    }
  });

  lessonForm.addEventListener('submit', handleFormSubmit);

  filterType.addEventListener('change', renderBoard);
  filterWeekday.addEventListener('change', renderBoard);
}

window.startEdit = startEdit;
window.updateStatus = updateStatus;
window.deleteLesson = deleteLesson;

объясни код