// DOM Elements
let taskForm, taskModal, modalTitle, addTaskBtn, closeModalBtn, cancelBtn, searchInput;
let progressBar, progressText, taskIdInput, taskTitleInput, taskPriorityInput, taskDueDateInput, taskTagsInput;
let todoTasks, inProgressTasks, doneTasks;

let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
let isEditMode = false;

function init() {
    // Wait for components to be loaded
    document.addEventListener('componentsLoaded', () => {
        // Get references to DOM elements after components are loaded
        taskForm = document.getElementById('taskForm');
        taskModal = document.getElementById('taskModal');
        modalTitle = document.getElementById('modalTitle');
        addTaskBtn = document.getElementById('addTaskBtn');
        closeModalBtn = document.getElementById('closeModal');
        cancelBtn = document.getElementById('cancelBtn');
        searchInput = document.getElementById('searchInput');
        progressBar = document.getElementById('progressBar');
        progressText = document.getElementById('progressText');
        taskIdInput = document.getElementById('taskId');
        taskTitleInput = document.getElementById('taskTitle');
        taskPriorityInput = document.getElementById('taskPriority');
        taskDueDateInput = document.getElementById('taskDueDate');
        taskTagsInput = document.getElementById('taskTags');
        todoTasks = document.getElementById('todo-tasks');
        inProgressTasks = document.getElementById('in-progress-tasks');
        doneTasks = document.getElementById('done-tasks');

        // Set up event listeners
        if (addTaskBtn) addTaskBtn.addEventListener('click', openAddTaskModal);
        if (closeModalBtn) closeModalBtn.addEventListener('click', closeModal);
        if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
        if (taskForm) taskForm.addEventListener('submit', handleTaskSubmit);
        if (searchInput) searchInput.addEventListener('input', filterTasks);
        
        window.addEventListener('click', (e) => {
            if (e.target === taskModal) {
                closeModal();
            }
        });
        
        // Set minimum date to today
        const today = new Date().toISOString().split('T')[0];
        if (taskDueDateInput) taskDueDateInput.min = today;
        
        // Initial render
        renderTasks();
        updateProgress();
    });
}

function renderTasks(filteredTasks = null) {
    const tasksToRender = filteredTasks || tasks;
    
    todoTasks.innerHTML = '';
    inProgressTasks.innerHTML = '';
    doneTasks.innerHTML = '';
    
    if (tasksToRender.length === 0) {
        const emptyState = document.createElement('div');
        emptyState.className = 'empty-state';
        emptyState.textContent = 'No tasks found. Add a new task to get started!';
        todoTasks.appendChild(emptyState);
        return;
    }
    
    tasksToRender.forEach(task => {
        const taskElement = createTaskElement(task);
        
        switch(task.status) {
            case 'todo':
                todoTasks.appendChild(taskElement);
                break;
            case 'in-progress':
                inProgressTasks.appendChild(taskElement);
                break;
            case 'done':
                doneTasks.appendChild(taskElement);
                break;
        }
    });
    
    makeTasksDraggable();
}

function createTaskElement(task) {
    const taskElement = document.createElement('div');
    taskElement.className = `task-card ${task.priority}`;
    taskElement.draggable = true;
    taskElement.dataset.id = task.id;
    
    const dueDate = new Date(task.dueDate);
    const formattedDate = dueDate.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
    
    const tags = task.tags ? task.tags.split(',').map(tag => tag.trim()).filter(tag => tag) : [];
    const tagsHtml = tags.length > 0 
        ? `<div class="task-tags">${tags.map(tag => `<span class="tag">${tag}</span>`).join('')}</div>`
        : '';
    
    // Priority indicator
    const priorityText = task.priority.charAt(0).toUpperCase() + task.priority.slice(1);
    const priorityClass = `priority-${task.priority}`;
    
    taskElement.innerHTML = `
        <div class="drag-handle" draggable="true">
            <i class="fas fa-grip-vertical"></i>
        </div>
        <h3>${task.title}</h3>
        <div class="task-due-date">
            <i class="far fa-calendar-alt"></i>
            <span>${formattedDate}</span>
            <span class="priority-indicator ${priorityClass}" title="${priorityText} Priority"></span>
        </div>
        ${tagsHtml}
        <div class="task-actions">
            <button class="edit-btn" data-id="${task.id}" title="Edit Task">
                <i class="fas fa-edit"></i> Edit
            </button>
            <button class="delete-btn" data-id="${task.id}" title="Delete Task">
                <i class="fas fa-trash"></i>
            </button>
        </div>
    `;
    
    // Add event listeners
    const editBtn = taskElement.querySelector('.edit-btn');
    const deleteBtn = taskElement.querySelector('.delete-btn');
    
    editBtn.addEventListener('click', () => openEditTaskModal(task.id));
    deleteBtn.addEventListener('click', () => deleteTask(task.id));
    
    return taskElement;
}

// Make tasks draggable
function makeTasksDraggable() {
    const draggableTasks = document.querySelectorAll('.task-card');
    
    draggableTasks.forEach(task => {
        task.addEventListener('dragstart', dragStart);
        task.addEventListener('dragend', dragEnd);
    });
    
    const dropzones = document.querySelectorAll('.tasks');
    dropzones.forEach(zone => {
        zone.addEventListener('dragover', dragOver);
        zone.addEventListener('dragenter', dragEnter);
        zone.addEventListener('dragleave', dragLeave);
        zone.addEventListener('drop', drop);
    });
}

// Drag and Drop Functions
let draggedTask = null;

function dragStart(e) {
    if (e.target.classList.contains('drag-handle') || e.target.closest('.drag-handle')) {
        e.preventDefault();
        return;
    }
    
    draggedTask = this;
    this.classList.add('dragging');
    
    // Set drag image to be the task being dragged
    setTimeout(() => {
        this.style.opacity = '0.5';
    }, 0);
    
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', this.dataset.id);
}

function dragEnd() {
    this.classList.remove('dragging');
    this.style.opacity = '1';
    
    // Remove drag-over class from all dropzones
    document.querySelectorAll('.tasks').forEach(zone => {
        zone.classList.remove('drag-over');
    });
}

function dragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    return false;
}

function dragEnter(e) {
    e.preventDefault();
    this.classList.add('drag-over');
}

function dragLeave() {
    this.classList.remove('drag-over');
}

function drop(e) {
    e.preventDefault();
    this.classList.remove('drag-over');
    
    if (draggedTask) {
        const taskId = draggedTask.dataset.id;
        const newStatus = this.closest('.column').dataset.status;
        
        updateTaskStatus(taskId, newStatus);
    }
    
    return false;
}

// Task CRUD Operations
function addTask(task) {
    const newTask = {
        id: Date.now().toString(),
        ...task,
        createdAt: new Date().toISOString()
    };
    
    tasks.push(newTask);
    saveTasks();
    renderTasks();
    updateProgress();
}

function updateTask(id, updatedTask) {
    const taskIndex = tasks.findIndex(task => task.id === id);
    
    if (taskIndex !== -1) {
        tasks[taskIndex] = { ...tasks[taskIndex], ...updatedTask };
        saveTasks();
        renderTasks();
        updateProgress();
        return true;
    }
    
    return false;
}

function deleteTask(id) {
    const taskElement = document.querySelector(`[data-id="${id}"]`);
    
    if (taskElement) {
        taskElement.classList.add('deleting');
        
        setTimeout(() => {
            tasks = tasks.filter(task => task.id !== id);
            saveTasks();
            renderTasks();
            updateProgress();
        }, 300);
    }
}

function updateTaskStatus(id, newStatus) {
    const task = tasks.find(task => task.id === id);
    
    if (task && task.status !== newStatus) {
        task.status = newStatus;
        saveTasks();
        renderTasks();
        updateProgress();
    }
}

function openAddTaskModal() {
    isEditMode = false;
    modalTitle.textContent = 'Add New Task';
    taskForm.reset();
    taskIdInput.value = '';
    
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    taskDueDateInput.value = tomorrow.toISOString().split('T')[0];
    
    openModal();
}

function openEditTaskModal(id) {
    const task = tasks.find(task => task.id === id);
    
    if (task) {
        isEditMode = true;
        modalTitle.textContent = 'Edit Task';
        
        taskIdInput.value = task.id;
        taskTitleInput.value = task.title;
        taskPriorityInput.value = task.priority;
        taskDueDateInput.value = task.dueDate;
        taskTagsInput.value = task.tags || '';
        
        openModal();
    }
}

function handleTaskSubmit(e) {
    e.preventDefault();
    
    const taskData = {
        title: taskTitleInput.value.trim(),
        priority: taskPriorityInput.value,
        dueDate: taskDueDateInput.value,
        tags: taskTagsInput.value,
        status: 'todo' 
    };
    
    if (isEditMode && taskIdInput.value) {
        const taskId = taskIdInput.value;
        updateTask(taskId, taskData);
    } else {
        addTask(taskData);
    }
    
    closeModal();
}

function openModal() {
    taskModal.classList.add('active');
    document.body.style.overflow = 'hidden';
    
    setTimeout(() => {
        taskTitleInput.focus();
    }, 100);
}

function closeModal() {
    taskModal.classList.remove('active');
    document.body.style.overflow = '';
    
    setTimeout(() => {
        taskForm.reset();
    }, 300);
}

function filterTasks() {
    const searchTerm = searchInput.value.toLowerCase();
    
    if (!searchTerm) {
        renderTasks();
        return;
    }
    
    const filteredTasks = tasks.filter(task => {
        const titleMatch = task.title.toLowerCase().includes(searchTerm);
        const tagsMatch = task.tags && task.tags.toLowerCase().includes(searchTerm);
        
        return titleMatch || tagsMatch;
    });
    
    renderTasks(filteredTasks);
}

function updateProgress() {
    const totalTasks = tasks.length;
    
    if (totalTasks === 0) {
        progressBar.style.width = '0%';
        progressText.textContent = '0% Complete';
        return;
    }
    
    const completedTasks = tasks.filter(task => task.status === 'done').length;
    const progress = Math.round((completedTasks / totalTasks) * 100);
    
    progressBar.style.width = `${progress}%`;
    progressText.textContent = `${progress}% Complete`;
    
    if (progress < 30) {
        progressBar.style.background = '#f56565'; 
        progressBar.style.background = '#ecc94b'; 
    } else {
        progressBar.style.background = '#48bb78'; 
    }
}

function saveTasks() {
    localStorage.setItem('tasks', JSON.stringify(tasks));
}

document.addEventListener('DOMContentLoaded', init);

function addSampleData() {
    if (tasks.length === 0) {
        const sampleTasks = [
            {
                id: '1',
                title: 'Complete project proposal',
                priority: 'high',
                dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                tags: 'work, important',
                status: 'todo',
                createdAt: new Date().toISOString()
            },
            {
                id: '2',
                title: 'Review pull requests',
                priority: 'medium',
                dueDate: new Date().toISOString().split('T')[0],
                tags: 'work, code',
                status: 'in-progress',
                createdAt: new Date().toISOString()
            },
            {
                id: '3',
                title: 'Update documentation',
                priority: 'low',
                dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                tags: 'docs',
                status: 'todo',
                createdAt: new Date().toISOString()
            },
            {
                id: '4',
                title: 'Team meeting',
                priority: 'medium',
                dueDate: new Date().toISOString().split('T')[0],
                tags: 'meeting',
                status: 'done',
                createdAt: new Date().toISOString()
            }
        ];
        
        tasks = sampleTasks;
        saveTasks();
        renderTasks();
        updateProgress();
    }
}

