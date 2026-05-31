document.addEventListener('DOMContentLoaded', () => {
  // Select all buttons on the calculator
  const buttons = document.querySelectorAll('.calculator-button');

  // Add hover effects to each button
  buttons.forEach(button => {
    button.addEventListener('mouseenter', () => {
      button.style.transition = 'background-color 0.3s ease, transform 0.3s ease';
      button.style.backgroundColor = '#f0f0f0'; // Lighten the button color on hover
      button.style.transform = 'scale(1.05)'; // Slightly enlarge the button
    });

    button.addEventListener('mouseleave', () => {
      button.style.backgroundColor = ''; // Reset to original color
      button.style.transform = 'scale(1)'; // Reset to original size
    });
  });

  // Add focus effects for better accessibility
  buttons.forEach(button => {
    button.addEventListener('focus', () => {
      button.style.outline = '2px solid #007BFF'; // Add a blue outline on focus
    });

    button.addEventListener('blur', () => {
      button.style.outline = ''; // Remove the outline when not focused
    });
  });
});