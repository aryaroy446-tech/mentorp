// ==========================================
// STATE MANAGEMENT & LOCAL STORAGE
// ==========================================

const STATE_KEY = 'financeAIState';

// Default state if nothing in localStorage
const defaultState = {
  income: 0,
  expenses: [], // { id, amount, category, desc, date }
  goals: [],    // { id, name, target, saved, deadline }
};

// Load state from localStorage or use default
let appState = JSON.parse(localStorage.getItem(STATE_KEY)) || defaultState;

// Save state back to localStorage
const saveState = () => {
  localStorage.setItem(STATE_KEY, JSON.stringify(appState));
  updateDashboard();
  renderGoals();
};

// ==========================================
// INITIALIZATION
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
  initMobileMenu();
  updateDashboard();
  renderGoals();
  setupEventListeners();
  
  // Set default dates to today if element exists
  const expDateEl = document.getElementById('exp-date');
  if (expDateEl) {
    expDateEl.valueAsDate = new Date();
  }
});

// ==========================================
// DASHBOARD LOGIC
// ==========================================

function updateDashboard() {
  const elTotalIncome = document.getElementById('total-income');
  const elTotalExpenses = document.getElementById('total-expenses');
  const elTotalSavings = document.getElementById('total-savings');
  const elBudgetHealth = document.getElementById('budget-health');

  // Skip if not on dashboard page
  if (!elTotalIncome) return;

  // Calculate totals
  const totalIncome = parseFloat(appState.income) || 0;
  const totalExpenses = appState.expenses.reduce((sum, exp) => sum + parseFloat(exp.amount), 0);
  const savings = totalIncome - totalExpenses;
  
  // Update DOM
  elTotalIncome.textContent = `$${totalIncome.toFixed(2)}`;
  elTotalExpenses.textContent = `$${totalExpenses.toFixed(2)}`;
  elTotalSavings.textContent = `$${savings.toFixed(2)}`;
  
  // Budget Health Indicator
  if (totalIncome === 0) {
    elBudgetHealth.textContent = "N/A";
    elBudgetHealth.style.color = "var(--text-muted)";
  } else {
    const expenseRatio = totalExpenses / totalIncome;
    if (expenseRatio <= 0.5) {
      elBudgetHealth.textContent = "Excellent";
      elBudgetHealth.style.color = "var(--accent-secondary)"; // Green/Teal
    } else if (expenseRatio <= 0.8) {
      elBudgetHealth.textContent = "Good";
      elBudgetHealth.style.color = "#ffd166"; // Yellow
    } else if (expenseRatio <= 1) {
      elBudgetHealth.textContent = "Warning";
      elBudgetHealth.style.color = "#ef476f"; // Coral
    } else {
      elBudgetHealth.textContent = "Critical";
      elBudgetHealth.style.color = "var(--danger-color)"; // Red
    }
  }

  updateCharts();
}

function updateCharts() {
  const doughnutEl = document.getElementById('expenseDoughnutChart');
  const lineEl = document.getElementById('spendingLineChart');

  if (!doughnutEl || !lineEl) return;

  // Chart colors to match dark theme
  const chartColors = ['#6c63ff', '#00d4aa', '#ff6b6b', '#ffd166', '#118ab2'];
  
  // 1. Doughnut Chart (Expense Categories)
  const categoryTotals = {};
  appState.expenses.forEach(exp => {
    categoryTotals[exp.category] = (categoryTotals[exp.category] || 0) + parseFloat(exp.amount);
  });
  
  const doughtnutLabels = Object.keys(categoryTotals);
  const doughnutData = Object.values(categoryTotals);
  
  const ctxDoughnut = doughnutEl.getContext('2d');
  
  // Cleanup old chart instance if exists globally or on element
  if (window.doughnutChartInstance) {
    window.doughnutChartInstance.destroy();
  }
  
  window.doughnutChartInstance = new Chart(ctxDoughnut, {
    type: 'doughnut',
    data: {
      labels: doughtnutLabels.length ? doughtnutLabels : ['No Expenses'],
      datasets: [{
        data: doughnutData.length ? doughnutData : [1],
        backgroundColor: doughnutData.length ? chartColors : ['#2a2a40'],
        borderWidth: 0,
        hoverOffset: 4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'bottom', labels: { color: '#e0e0e0', font: { family: 'Inter' } } }
      }
    }
  });

  // 2. Line Chart (6 Month Trend)
  const monthlyData = {};
  appState.expenses.forEach(exp => {
    const month = exp.date.substring(0, 7); // YYYY-MM
    monthlyData[month] = (monthlyData[month] || 0) + parseFloat(exp.amount);
  });
  
  const sortedMonths = Object.keys(monthlyData).sort().slice(-6);
  const chartMonthlyData = sortedMonths.map(m => monthlyData[m]);
  
  const monthLabels = sortedMonths.map(m => {
    const d = new Date(m + "-01");
    return d.toLocaleString('default', { month: 'short' });
  });

  const ctxLine = lineEl.getContext('2d');
  
  if (window.lineChartInstance) {
    window.lineChartInstance.destroy();
  }
  
  window.lineChartInstance = new Chart(ctxLine, {
    type: 'line',
    data: {
      labels: monthLabels.length ? monthLabels : ['Current'],
      datasets: [{
        label: 'Expenses',
        data: chartMonthlyData.length ? chartMonthlyData : [0],
        borderColor: '#6c63ff',
        backgroundColor: 'rgba(108, 99, 255, 0.1)',
        borderWidth: 3,
        fill: true,
        tension: 0.4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: { beginAtZero: true, grid: { color: '#2a2a40' }, ticks: { color: '#888aaa' } },
        x: { grid: { display: false }, ticks: { color: '#888aaa' } }
      },
      plugins: {
        legend: { display: false }
      }
    }
  });
}

// ==========================================
// EVENT LISTENERS
// ==========================================

function setupEventListeners() {
  const expenseForm = document.getElementById('expense-form');
  const incomeForm = document.getElementById('income-form');
  const goalForm = document.getElementById('goal-form');
  const chatForm = document.getElementById('chat-form');

  if (incomeForm) {
      incomeForm.addEventListener('submit', (e) => {
        e.preventDefault();
        appState.income = parseFloat(document.getElementById('inc-amount').value);
        saveState();
        incomeForm.reset();
      });
  }

  if (expenseForm) {
      expenseForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const newExpense = {
          id: Date.now().toString(),
          amount: document.getElementById('exp-amount').value,
          category: document.getElementById('exp-category').value,
          desc: document.getElementById('exp-desc').value,
          date: document.getElementById('exp-date').value
        };
        appState.expenses.push(newExpense);
        saveState();
        expenseForm.reset();
        const dateEl = document.getElementById('exp-date');
        if(dateEl) dateEl.valueAsDate = new Date();
      });
  }

  if (goalForm) {
      goalForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const newGoal = {
          id: Date.now().toString(),
          name: document.getElementById('goal-name').value,
          target: parseFloat(document.getElementById('goal-target').value),
          saved: parseFloat(document.getElementById('goal-saved').value) || 0,
          deadline: document.getElementById('goal-deadline').value
        };
        appState.goals.push(newGoal);
        saveState();
        goalForm.reset();
      });
  }

  if (chatForm) {
      chatForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = document.getElementById('chat-input');
        const msg = input.value.trim();
        if(msg) {
          appendMessage(msg, 'user');
          input.value = '';
          simulateAIResponse(msg);
        }
      });
  }

  document.querySelectorAll('.quick-reply-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const msg = btn.textContent;
      appendMessage(msg, 'user');
      simulateAIResponse(msg);
    });
  });
}

// ==========================================
// GOAL TRACKER LOGIC
// ==========================================

function renderGoals() {
  const goalsList = document.getElementById('goals-list');
  if (!goalsList) return;

  goalsList.innerHTML = '';
  
  if (appState.goals.length === 0) {
    goalsList.innerHTML = '<p style="color:var(--text-muted); text-align:center; grid-column:1/-1;">No goals added yet. Start planning!</p>';
    return;
  }
  
  appState.goals.forEach(goal => {
    const percent = Math.min(100, Math.max(0, (goal.saved / goal.target) * 100));
    const today = new Date();
    const deadlineDate = new Date(goal.deadline);
    const timeDiff = deadlineDate.getTime() - today.getTime();
    const daysRemaining = Math.ceil(timeDiff / (1000 * 3600 * 24));
    
    let barColor = 'var(--accent-color)'; 
    let daysText = `${daysRemaining} days left`;
    
    if (daysRemaining < 0) {
      daysText = `${Math.abs(daysRemaining)} days overdue`;
      barColor = 'var(--danger-color)';
    } else if (daysRemaining < 30) {
      barColor = '#ffd166';
    }
    
    if (percent >= 100) {
      barColor = 'var(--accent-secondary)';
      daysText = 'Goal Achieved! 🎉';
    }

    const goalCard = document.createElement('div');
    goalCard.className = 'goal-card glass-card';
    goalCard.innerHTML = `
      <div class="goal-header">
        <span class="goal-name">${goal.name}</span>
        <button class="delete-btn" onclick="deleteGoal('${goal.id}')" aria-label="Delete goal">&times;</button>
      </div>
      <div class="goal-stats">
        <span>$${parseFloat(goal.saved).toFixed(2)} / $${parseFloat(goal.target).toFixed(2)}</span>
        <span>${percent.toFixed(1)}%</span>
      </div>
      <div class="progress-bar-container">
        <div class="progress-bar" style="width: ${percent}%; background-color: ${barColor};"></div>
      </div>
      <div class="goal-footer" style="color: ${daysRemaining < 0 && percent < 100 ? 'var(--danger-color)' : 'var(--text-muted)'}">
        ${daysText}
      </div>
    `;
    goalsList.appendChild(goalCard);
  });
}

window.deleteGoal = function(id) {
  appState.goals = appState.goals.filter(g => g.id !== id);
  saveState();
};

// ==========================================
// AI ADVISOR LOGIC (Integrated Gemini)
// ==========================================

function appendMessage(text, sender) {
  const messagesContainer = document.getElementById('chat-messages');
  if(!messagesContainer) return;

  const indicator = document.getElementById('typing-indicator');
  const msgDiv = document.createElement('div');
  msgDiv.className = `message ${sender}-message`;
  msgDiv.textContent = text;
  
  messagesContainer.insertBefore(msgDiv, indicator);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

async function simulateAIResponse(userMsg) {
  const indicator = document.getElementById('typing-indicator');
  const messagesContainer = document.getElementById('chat-messages');
  if(!indicator || !messagesContainer) return;

  indicator.classList.remove('hidden');
  messagesContainer.scrollTop = messagesContainer.scrollHeight;

  try {
    const totalIncome = appState.income || 0;
    const totalExpenses = appState.expenses.reduce((sum, exp) => sum + parseFloat(exp.amount), 0);
    const Categories = JSON.stringify(appState.expenses.map(e => ({cat: e.category, amt: e.amount})));
    
    // Construct rich context prompt
    const prompt = `You are a professional, motivating AI Financial Advisor. 
    UserData: Monthly Income: $${totalIncome}, Total Monthly Expenses: $${totalExpenses}.
    Detailed Spending Breakdown: ${Categories}.
    
    Respond concisely to this user question: "${userMsg}". 
    If they are overspending relative to their income, offer 1 specific tip. If they ask about saving, refer to their specific spending data.`;

    // API Call to Gemini (Using the user's provided key)
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=AIzaSyDV88jVofjkFOYp9MroTmhJ24yVpBR1GMs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
    });

    const data = await response.json();
    
    if (data.candidates && data.candidates[0].content.parts[0].text) {
        const aiText = data.candidates[0].content.parts[0].text;
        indicator.classList.add('hidden');
        appendMessage(aiText, 'ai');
    } else {
        throw new Error('Empty AI response');
    }
    
  } catch (error) {
    console.error("AI Error:", error);
    indicator.classList.add('hidden');
    appendMessage("I'm having trouble accessing my intelligence right now. Let's try again in a moment!", 'ai');
  }
}

// ==========================================
// MOBILE MENU NAVIGATION
// ==========================================

function initMobileMenu() {
  const mobileMenuToggle = document.getElementById('mobile-menu-toggle');
  const navLinks = document.getElementById('nav-links');
  if(!mobileMenuToggle || !navLinks) return;
  
  mobileMenuToggle.addEventListener('click', () => {
    navLinks.classList.toggle('active');
  });
  
  navLinks.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('active');
    });
  });
}
