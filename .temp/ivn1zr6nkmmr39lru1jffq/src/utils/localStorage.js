// src/utils/localStorage.js

// Key used for storing todos in local storage
const TODOS_STORAGE_KEY = 'todoApp.todos';

/**
 * Loads todos from local storage.
 * @returns {Array} An array of todo objects or an empty array if none are found.
 */
function loadTodos() {
  try {
    const todosJson = localStorage.getItem(TODOS_STORAGE_KEY);
    return todosJson ? JSON.parse(todosJson) : [];
  } catch (error) {
    console.error('Error loading todos from local storage:', error);
    return [];
  }
}

/**
 * Saves todos to local storage.
 * @param {Array} todos - An array of todo objects to be saved.
 */
function saveTodos(todos) {
  try {
    const todosJson = JSON.stringify(todos);
    localStorage.setItem(TODOS_STORAGE_KEY, todosJson);
  } catch (error) {
    console.error('Error saving todos to local storage:', error);
  }
}