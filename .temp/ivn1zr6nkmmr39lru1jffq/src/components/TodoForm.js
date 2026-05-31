import React, { useState } from 'react';

// TodoForm component provides a form to add new todo items
function TodoForm({ addTodo }) {
  const [inputValue, setInputValue] = useState('');

  // Handle changes in the input field
  const handleChange = (e) => {
    setInputValue(e.target.value);
  };

  // Handle form submission
  const handleSubmit = (e) => {
    e.preventDefault();
    if (inputValue.trim()) {
      addTodo(inputValue.trim());
      setInputValue(''); // Clear the input field after adding the todo
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <input
        type="text"
        value={inputValue}
        onChange={handleChange}
        placeholder="Add a new todo"
        aria-label="Add a new todo"
      />
      <button type="submit">Add</button>
    </form>
  );
}