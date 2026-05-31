import React from 'react';
import TodoItem from './TodoItem';

// TodoList component that receives a list of todos and functions to handle updates
const TodoList = ({ todos, onToggleComplete, onDelete, onEdit }) => {
  return (
    <ul className="todo-list">
      {todos.map(todo => (
        <TodoItem
          key={todo.id}
          todo={todo}
          onToggleComplete={onToggleComplete}
          onDelete={onDelete}
          onEdit={onEdit}
        />
      ))}
    </ul>
  );
};

export default TodoList;