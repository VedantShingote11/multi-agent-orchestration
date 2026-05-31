# Todo App React LocalStorage

This project is a simple and full-featured ToDo application built using React. It utilizes the browser's local storage to persist data, ensuring that your tasks remain saved even after refreshing the page or closing the browser.

## Features

- **Add New Todo Items**: Easily add new tasks to your todo list.
- **Edit Existing Todo Items**: Modify the details of your existing tasks.
- **Delete Todo Items**: Remove tasks that are no longer needed.
- **Mark Todo Items as Completed**: Keep track of completed tasks by marking them as done.
- **Persist Todo Items in Local Storage**: Your tasks are saved in the browser's local storage, so they are not lost on refresh.
- **Filter Todo Items by Status**: View all tasks, only active tasks, or only completed tasks.

## Installation

To get started with the Todo App, follow these steps:

1. **Clone the repository**:
   ```bash
   git clone https://github.com/yourusername/todo-app-react-localstorage.git
   cd todo-app-react-localstorage
   ```

2. **Install dependencies**:
   Ensure you have Node.js installed, then run:
   ```bash
   npm install
   ```

3. **Start the development server**:
   ```bash
   npm start
   ```

   This will start the app in development mode. Open [http://localhost:3000](http://localhost:3000) to view it in the browser.

## Usage

- **Adding a Todo**: Use the input field at the top of the app to add a new todo item. Press "Enter" or click the "Add" button to save the task.
- **Editing a Todo**: Click on the text of a todo item to edit it. Press "Enter" to save changes.
- **Deleting a Todo**: Click the "Delete" button next to a todo item to remove it from the list.
- **Marking a Todo as Completed**: Click the checkbox next to a todo item to mark it as completed or uncompleted.
- **Filtering Todos**: Use the filter buttons to switch between viewing all tasks, only active tasks, or only completed tasks.

## Project Structure

- **public/index.html**: The main HTML file that includes the React app's root div.
- **src/index.js**: Entry point for the React application. Renders the App component into the root div.
- **src/App.js**: Main application component that holds the state and logic for the todo app.
- **src/components/**: Contains all the React components used in the app, such as TodoList, TodoItem, TodoForm, and TodoFilter.
- **src/utils/localStorage.js**: Utility functions for interacting with local storage to persist todo items.

## Environment Variables

Create a `.env` file in the root directory to configure environment variables. You can refer to `.env.example` for the required variables.

## Contributing

Contributions are welcome! Please fork the repository and submit a pull request for any improvements or bug fixes.

## License

This project is open-source and available under the MIT License.