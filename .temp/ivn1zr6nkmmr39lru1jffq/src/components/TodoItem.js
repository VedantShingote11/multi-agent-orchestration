import React, { useState } from 'react';

function TodoItem({ todo, onToggleComplete, onDelete, onEdit }) {
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(todo.text);

  const handleEditChange = (e) => {
    setEditText(e.target.value);
  };

  const handleEditSubmit = (e) => {
    e.preventDefault();
    onEdit(todo.id, editText);
    setIsEditing(false);
  };

  return (
    <li className={`todo-item ${todo.completed ? 'completed' : ''}`}>
      {isEditing ? (
        <form onSubmit={handleEditSubmit}>
          <input
            type="text"
            value={editText}
            onChange={handleEditChange}
            className="edit-input"
          />
          <button type="submit" className="save-button">Save</button>
        </form>
      ) : (
        <>
          <span
            className="todo-text"
            onClick={() => onToggleComplete(todo.id)}
          >
            {todo.text}
          </span>
          <button
            onClick={() => setIsEditing(true)}
            className="edit-button"
          >
            Edit
          </button>
          <button
            onClick={() => onDelete(todo.id)}
            className="delete-button"
          >
            Delete
          </button>
        </>
      )}
    </li>
  );
}