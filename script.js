// ==========================================
// Initial Configuration & State Variables
// ==========================================

// Pre-defined Admin Credentials
const ADMIN_USERNAME = 'admin';
const ADMIN_PASSWORD = 'admin123';
const MAX_BORROW_LIMIT = 3;

// Application State
let currentUser = null; // Stores username of logged in user
let currentRole = null; // 'admin' or 'user'

// ==========================================
// Data Initialization (LocalStorage DB)
// ==========================================

// Initialize LocalStorage with empty arrays if not present
if (!localStorage.getItem('users')) {
    localStorage.setItem('users', JSON.stringify([]));
}
if (!localStorage.getItem('books')) {
    localStorage.setItem('books', JSON.stringify([]));
}

// Helpers to get/set data
function getUsers() { return JSON.parse(localStorage.getItem('users')); }
function saveUsers(users) { localStorage.setItem('users', JSON.stringify(users)); }
function getBooks() { return JSON.parse(localStorage.getItem('books')); }
function saveBooks(books) { localStorage.setItem('books', JSON.stringify(books)); }

// ==========================================
// Utility Functions
// ==========================================

/**
 * Switch top-level views/pages
 * @param {string} viewId - The ID of the section to show
 */
function showView(viewId) {
    // Hide all views
    document.querySelectorAll('.view').forEach(view => {
        view.classList.remove('active');
        view.classList.add('hidden');
    });
    // Show requested view
    const target = document.getElementById(viewId);
    if(target) {
        target.classList.remove('hidden');
        target.classList.add('active');
    }
}

/**
 * Display a toast notification
 * @param {string} message - Notification text
 * @param {string} type - 'success', 'error', 'warning', 'info'
 */
function notify(message, type = 'info') {
    const area = document.getElementById('notification-area');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    // Add icon based on type
    let icon = 'info-circle';
    if(type === 'success') icon = 'check-circle';
    if(type === 'error') icon = 'exclamation-circle';
    if(type === 'warning') icon = 'exclamation-triangle';

    toast.innerHTML = `<i class="fas fa-${icon}"></i> <span>${message}</span>`;
    area.appendChild(toast);

    // Auto-remove after 3 seconds
    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

/**
 * Generate a unique ID for books
 */
function generateId() {
    return '_' + Math.random().toString(36).substr(2, 9);
}

/**
 * Format date nicely
 */
function formatDate(dateString) {
    if(!dateString) return '-';
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
}

/**
 * Check if a date is within X days from now
 */
function isNearDeadline(dueDateStr) {
    if(!dueDateStr) return false;
    const due = new Date(dueDateStr);
    const now = new Date();
    const diffTime = due - now;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays <= 3 && diffDays >= 0; // Due in next 3 days
}

function isOverdue(dueDateStr) {
    if(!dueDateStr) return false;
    const due = new Date(dueDateStr);
    const now = new Date();
    return now > due;
}

// ==========================================
// Authentication System
// ==========================================

// Switch between Login and Signup tabs in User Auth View
function switchAuthTab(tab) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.getElementById('user-login-form').classList.add('hidden');
    document.getElementById('user-login-form').classList.remove('active');
    document.getElementById('user-signup-form').classList.add('hidden');
    document.getElementById('user-signup-form').classList.remove('active');

    if(tab === 'login') {
        document.querySelector('.tab:nth-child(1)').classList.add('active');
        document.getElementById('user-login-form').classList.remove('hidden');
        document.getElementById('user-login-form').classList.add('active');
    } else {
        document.querySelector('.tab:nth-child(2)').classList.add('active');
        document.getElementById('user-signup-form').classList.remove('hidden');
        document.getElementById('user-signup-form').classList.add('active');
    }
}

function handleAdminLogin(e) {
    e.preventDefault();
    const user = document.getElementById('admin-username').value;
    const pass = document.getElementById('admin-password').value;

    if (user === ADMIN_USERNAME && pass === ADMIN_PASSWORD) {
        loginSuccess('admin', user);
    } else {
        notify('Invalid admin credentials', 'error');
    }
    e.target.reset();
}

function handleUserSignup(e) {
    e.preventDefault();
    const user = document.getElementById('user-signup-username').value.trim();
    const pass = document.getElementById('user-signup-password').value;

    if(!user || !pass) return notify('Please fill all fields', 'error');

    const users = getUsers();
    if(users.find(u => u.username === user)) {
        return notify('Username already exists', 'error');
    }

    users.push({ username: user, password: pass, role: 'user' });
    saveUsers(users);
    notify('Account created successfully! Please login.', 'success');
    switchAuthTab('login');
    e.target.reset();
}

function handleUserLogin(e) {
    e.preventDefault();
    const user = document.getElementById('user-login-username').value.trim();
    const pass = document.getElementById('user-login-password').value;

    const users = getUsers();
    const validUser = users.find(u => u.username === user && u.password === pass);

    if(validUser) {
        loginSuccess('user', user);
    } else {
        notify('Invalid username or password', 'error');
    }
    e.target.reset();
}

function loginSuccess(role, username) {
    currentUser = username;
    currentRole = role;
    
    // Update Navbar
    document.getElementById('navbar').classList.remove('hidden');
    document.getElementById('nav-user-info').innerText = role === 'admin' ? 'Administrator' : `Hi, ${username}`;

    if (role === 'admin') {
        showView('admin-dashboard-view');
        initAdminDashboard();
    } else {
        showView('user-dashboard-view');
        initUserDashboard();
    }
    notify(`Logged in successfully as ${username}`, 'success');
}

function logout() {
    currentUser = null;
    currentRole = null;
    document.getElementById('navbar').classList.add('hidden');
    showView('landing-view');
    notify('Logged out', 'info');
}

// ==========================================
// Admin Dashboard Features
// ==========================================

function initAdminDashboard() {
    renderAdminStats();
    renderAdminBooks();
    renderAdminBorrowedBooks();
}

function renderAdminStats() {
    const books = getBooks();
    const total = books.length;
    const borrowed = books.filter(b => !b.isAvailable).length;
    const available = total - borrowed;

    document.getElementById('stat-total-books').innerText = total;
    document.getElementById('stat-borrowed-books').innerText = borrowed;
    document.getElementById('stat-available-books').innerText = available;
}

function handleBookSubmit(e) {
    e.preventDefault();
    const idInput = document.getElementById('book-id');
    const title = document.getElementById('book-title').value.trim();
    const author = document.getElementById('book-author').value.trim();
    const category = document.getElementById('book-category').value;

    if(!title || !author || !category) return notify('Title, Author, and Category are required', 'error');

    let books = getBooks();
    
    if (idInput.value) {
        // Edit Mode
        const index = books.findIndex(b => b.id === idInput.value);
        if(index !== -1) {
            books[index].title = title;
            books[index].author = author;
            books[index].category = category;
            notify('Book updated successfully', 'success');
        }
    } else {
        // Add Mode
        const newBook = {
            id: generateId(),
            title,
            author,
            category,
            isAvailable: true,
            borrower: null,
            dueDate: null
        };
        books.push(newBook);
        notify('Book added successfully', 'success');
    }

    saveBooks(books);
    resetBookForm();
    initAdminDashboard(); // Refresh stats and lists
}

function resetBookForm() {
    document.getElementById('book-form').reset();
    document.getElementById('book-id').value = '';
    // select elements reset automatically with form.reset(), but explicit reset is better for selectedIndex
    document.getElementById('book-category').selectedIndex = 0;
    document.getElementById('book-form-title').innerText = 'Add New Book';
    document.getElementById('book-form-submit').innerText = 'Add Book';
    document.getElementById('book-form-cancel').classList.add('hidden');
}

function editBook(id) {
    const books = getBooks();
    const book = books.find(b => b.id === id);
    if(book) {
        document.getElementById('book-id').value = book.id;
        document.getElementById('book-title').value = book.title;
        document.getElementById('book-author').value = book.author;
        document.getElementById('book-category').value = book.category || '';
        
        document.getElementById('book-form-title').innerText = 'Edit Book';
        document.getElementById('book-form-submit').innerText = 'Update Book';
        document.getElementById('book-form-cancel').classList.remove('hidden');
    }
}

function deleteBook(id) {
    if(confirm('Are you sure you want to delete this book?')) {
        let books = getBooks();
        // Prevent deleting borrowed books
        const book = books.find(b => b.id === id);
        if(book && !book.isAvailable) {
            return notify('Cannot delete a book that is currently borrowed', 'error');
        }

        books = books.filter(b => b.id !== id);
        saveBooks(books);
        notify('Book deleted', 'info');
        initAdminDashboard();
    }
}

function renderAdminBooks(filterText = '') {
    const books = getBooks();
    const tbody = document.querySelector('#admin-books-table tbody');
    tbody.innerHTML = '';

    const filtered = books.filter(b => 
        b.title.toLowerCase().includes(filterText.toLowerCase()) || 
        b.author.toLowerCase().includes(filterText.toLowerCase())
    );

    if(filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align:center">No books found.</td></tr>';
        return;
    }

    filtered.forEach(book => {
        const tr = document.createElement('tr');
        const statusBadge = book.isAvailable ? 
            '<span class="badge badge-success">Available</span>' : 
            `<span class="badge badge-warning">Borrowed by ${book.borrower}</span>`;

        tr.innerHTML = `
            <td>${book.title}</td>
            <td>${book.author}</td>
            <td><span class="badge ${book.category ? 'badge-info' : ''}" style="${book.category ? 'background-color: var(--surface-border);' : ''}">${book.category || '-'}</span></td>
            <td>${statusBadge}</td>
            <td>
                <button class="btn btn-outline" onclick="editBook('${book.id}')" title="Edit"><i class="fas fa-edit"></i></button>
                <button class="btn btn-danger" onclick="deleteBook('${book.id}')" title="Delete"><i class="fas fa-trash"></i></button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function filterAdminBooks() {
    const text = document.getElementById('admin-search').value;
    renderAdminBooks(text);
}

function renderAdminBorrowedBooks() {
    const books = getBooks();
    const tbody = document.querySelector('#admin-borrowed-table tbody');
    tbody.innerHTML = '';

    const borrowed = books.filter(b => !b.isAvailable);
    
    if(borrowed.length === 0) {
        tbody.innerHTML = '<tr><td colspan="3" style="text-align:center">No books currently borrowed.</td></tr>';
        return;
    }

    borrowed.forEach(book => {
        const tr = document.createElement('tr');
        const overdue = isOverdue(book.dueDate);
        const dateDisplay = overdue ? 
            `<span style="color: var(--danger-color)">${formatDate(book.dueDate)} (Overdue!)</span>` : 
            formatDate(book.dueDate);

        tr.innerHTML = `
            <td>${book.title}</td>
            <td>${book.borrower}</td>
            <td>${dateDisplay}</td>
        `;
        tbody.appendChild(tr);
    });
}

// ==========================================
// User Dashboard Features
// ==========================================

function initUserDashboard() {
    checkDeadlines();
    renderUserBorrowed();
    renderUserAvailableBooks();
}

function checkDeadlines() {
    const books = getBooks();
    const myBorrowed = books.filter(b => b.borrower === currentUser);
    
    let hasAlert = false;
    myBorrowed.forEach(b => {
        if(isOverdue(b.dueDate)) {
            notify(`Watch out! "${b.title}" is OVERDUE!`, 'error');
            hasAlert = true;
        } else if (isNearDeadline(b.dueDate)) {
            notify(`Reminder: "${b.title}" is due soon (${formatDate(b.dueDate)})`, 'warning');
            hasAlert = true;
        }
    });

    if(!hasAlert && myBorrowed.length > 0) {
        notify('All your borrowed books are good on time.', 'success');
    }
}

function renderUserBorrowed() {
    const books = getBooks();
    const myBorrowed = books.filter(b => b.borrower === currentUser);
    
    // Update counter
    document.getElementById('user-borrow-count').innerText = `Borrowed: ${myBorrowed.length}/${MAX_BORROW_LIMIT}`;
    if (myBorrowed.length >= MAX_BORROW_LIMIT) {
        document.getElementById('user-borrow-count').className = 'badge badge-danger';
    } else {
        document.getElementById('user-borrow-count').className = 'badge badge-success';
    }

    const tbody = document.querySelector('#user-borrowed-table tbody');
    tbody.innerHTML = '';

    if(myBorrowed.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align:center">You haven\'t borrowed any books yet.</td></tr>';
        return;
    }

    myBorrowed.forEach(book => {
        const tr = document.createElement('tr');
        const overdue = isOverdue(book.dueDate);
        const near = isNearDeadline(book.dueDate);
        
        let dateClass = '';
        if(overdue) dateClass = 'color: var(--danger-color); font-weight: bold;';
        else if(near) dateClass = 'color: var(--warning-color); font-weight: bold;';

        tr.innerHTML = `
            <td>${book.title}</td>
            <td>${book.author}</td>
            <td style="${dateClass}">${formatDate(book.dueDate)} ${overdue ? '(Overdue)' : ''}</td>
            <td>
                <button class="btn btn-primary" onclick="returnBook('${book.id}')">Return</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function renderUserAvailableBooks(filterText = '') {
    const books = getBooks();
    // Only show available books
    let available = books.filter(b => b.isAvailable);
    
    if(filterText) {
        available = available.filter(b => 
            b.title.toLowerCase().includes(filterText.toLowerCase()) || 
            b.author.toLowerCase().includes(filterText.toLowerCase())
        );
    }

    const grid = document.getElementById('user-books-grid');
    grid.innerHTML = '';

    if(available.length === 0) {
        grid.innerHTML = '<p>No available books match your search.</p>';
        return;
    }

    available.forEach(book => {
        const div = document.createElement('div');
        div.className = 'book-card';
        const categoryBadge = book.category ? `<div class="book-card-category"><span class="badge" style="background-color: var(--surface-border); border: 1px solid var(--text-secondary); color: var(--text-primary);">${book.category}</span></div>` : '';
        div.innerHTML = `
            <div>
                <div class="book-card-title">${book.title}</div>
                <div class="book-card-author">by ${book.author}</div>
                ${categoryBadge}
            </div>
            <div class="book-card-actions">
                <button class="btn btn-primary" style="width:100%" onclick="openBorrowModal('${book.id}', '${book.title}')">Borrow Book</button>
            </div>
        `;
        grid.appendChild(div);
    });
}

function filterUserBooks() {
    const text = document.getElementById('user-search').value;
    renderUserAvailableBooks(text);
}

// Borrow Modal Logic
function openBorrowModal(id, title) {
    const books = getBooks();
    const currentlyBorrowed = books.filter(b => b.borrower === currentUser).length;
    
    if(currentlyBorrowed >= MAX_BORROW_LIMIT) {
        return notify(`You have reached the limit of ${MAX_BORROW_LIMIT} books. Please return a book first.`, 'error');
    }

    document.getElementById('borrow-book-id').value = id;
    document.getElementById('borrow-book-title').innerText = `Book: ${title}`;
    document.getElementById('borrow-modal').classList.remove('hidden');
}

function closeBorrowModal() {
    document.getElementById('borrow-modal').classList.add('hidden');
    document.getElementById('borrow-form').reset();
}

function confirmBorrow(e) {
    e.preventDefault();
    const id = document.getElementById('borrow-book-id').value;
    const days = parseInt(document.getElementById('borrow-days').value);
    
    const books = getBooks();
    const index = books.findIndex(b => b.id === id);
    
    if(index !== -1 && books[index].isAvailable) {
        // Calculate due date
        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + days);
        
        books[index].isAvailable = false;
        books[index].borrower = currentUser;
        books[index].dueDate = dueDate.toISOString();
        
        saveBooks(books);
        notify(`Successfully borrowed "${books[index].title}"`, 'success');
        closeBorrowModal();
        initUserDashboard(); // Refresh UI
    } else {
        notify('Book is no longer available!', 'error');
        closeBorrowModal();
    }
}

function returnBook(id) {
    if(confirm('Are you sure you want to return this book?')) {
        const books = getBooks();
        const index = books.findIndex(b => b.id === id);
        
        if(index !== -1 && books[index].borrower === currentUser) {
            books[index].isAvailable = true;
            books[index].borrower = null;
            books[index].dueDate = null;
            
            saveBooks(books);
            notify(`Successfully returned "${books[index].title}"`, 'success');
            initUserDashboard(); // Refresh UI
        }
    }
}

// Initialize the app view
document.addEventListener('DOMContentLoaded', () => {
    // If we want to persist login (optional enhancement)
    // we could use sessionStorage or a current_user key in localstorage.
    // However, keeping it simple: always start at landing page.
    showView('landing-view');
});
