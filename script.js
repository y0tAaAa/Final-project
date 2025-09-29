// ===== GLOBAL STATE =====
const AppState = {
    currentTheme: localStorage.getItem('theme') || 'light',
    sliderIntervals: new Map(),
    activeSliders: new Map()
};

// ===== UTILITY FUNCTIONS =====

// Theme management
function initTheme() {
    document.documentElement.setAttribute('data-theme', AppState.currentTheme);
    updateThemeIcon();
}

function toggleTheme() {
    AppState.currentTheme = AppState.currentTheme === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', AppState.currentTheme);
    localStorage.setItem('theme', AppState.currentTheme);
    updateThemeIcon();
}

function updateThemeIcon() {
    const themeIcon = document.querySelector('.theme-toggle__icon');
    if (themeIcon) {
        themeIcon.textContent = AppState.currentTheme === 'light' ? '🌙' : '☀️';
    }
}

// Debounce function for performance
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Copy to clipboard utility
async function copyToClipboard(text) {
    try {
        await navigator.clipboard.writeText(text);
        showNotification('Скопировано в буфер обмена!', 'success');
    } catch (err) {
        // Fallback for older browsers
        const textArea = document.createElement('textarea');
        textArea.value = text;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        showNotification('Скопировано в буфер обмена!', 'success');
    }
}

// Show notification
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification--${type}`;
    notification.textContent = message;
    
    // Add styles
    Object.assign(notification.style, {
        position: 'fixed',
        top: '20px',
        right: '20px',
        padding: '12px 24px',
        borderRadius: '8px',
        color: 'white',
        fontWeight: '500',
        zIndex: '1000',
        opacity: '0',
        transform: 'translateY(-20px)',
        transition: 'all 0.3s ease'
    });
    
    // Set background color based on type
    const colors = {
        success: '#28a745',
        error: '#dc3545',
        warning: '#ffc107',
        info: '#17a2b8'
    };
    notification.style.backgroundColor = colors[type] || colors.info;
    
    document.body.appendChild(notification);
    
    // Animate in
    requestAnimationFrame(() => {
        notification.style.opacity = '1';
        notification.style.transform = 'translateY(0)';
    });
    
    // Remove after 3 seconds
    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transform = 'translateY(-20px)';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 3000);
}

// ===== NAVIGATION =====

function initNavigation() {
    const navToggle = document.querySelector('.nav__toggle');
    const navMenu = document.querySelector('.nav__menu');
    const themeToggle = document.querySelector('.theme-toggle');
    
    // Hamburger menu
    if (navToggle && navMenu) {
        navToggle.addEventListener('click', () => {
            navToggle.classList.toggle('active');
            navMenu.classList.toggle('active');
        });
        
        // Close menu when clicking on links
        navMenu.addEventListener('click', (e) => {
            if (e.target.classList.contains('nav__link')) {
                navToggle.classList.remove('active');
                navMenu.classList.remove('active');
            }
        });
        
        // Close menu when clicking outside
        document.addEventListener('click', (e) => {
            if (!navToggle.contains(e.target) && !navMenu.contains(e.target)) {
                navToggle.classList.remove('active');
                navMenu.classList.remove('active');
            }
        });
    }
    
    // Theme toggle
    if (themeToggle) {
        themeToggle.addEventListener('click', toggleTheme);
    }
}

// ===== SLIDERS =====

class Slider {
    constructor(container) {
        this.container = container;
        this.slides = container.querySelector('.slider__slides');
        this.slideElements = container.querySelectorAll('.slide');
        this.prevBtn = container.querySelector('.slider__btn--prev');
        this.nextBtn = container.querySelector('.slider__btn--next');
        this.indicators = container.querySelectorAll('.slider__indicator');
        this.currentSlide = 0;
        this.autoplay = container.dataset.autoplay === 'true';
        this.autoplayInterval = parseInt(container.dataset.interval) || 5000;
        this.intervalId = null;
        
        this.init();
    }
    
    init() {
        if (this.slideElements.length === 0) return;
        
        this.updateSlider();
        this.bindEvents();
        
        if (this.autoplay) {
            this.startAutoplay();
        }
    }
    
    bindEvents() {
        if (this.prevBtn) {
            this.prevBtn.addEventListener('click', () => this.prevSlide());
        }
        
        if (this.nextBtn) {
            this.nextBtn.addEventListener('click', () => this.nextSlide());
        }
        
        // Indicator clicks
        this.indicators.forEach((indicator, index) => {
            indicator.addEventListener('click', () => this.goToSlide(index));
        });
        
        // Pause autoplay on hover
        if (this.autoplay) {
            this.container.addEventListener('mouseenter', () => this.stopAutoplay());
            this.container.addEventListener('mouseleave', () => this.startAutoplay());
        }
        
        // Touch/swipe support
        this.addTouchSupport();
    }
    
    addTouchSupport() {
        let startX = 0;
        let endX = 0;
        
        this.slides.addEventListener('touchstart', (e) => {
            startX = e.touches[0].clientX;
        });
        
        this.slides.addEventListener('touchend', (e) => {
            endX = e.changedTouches[0].clientX;
            const diff = startX - endX;
            
            if (Math.abs(diff) > 50) { // Minimum swipe distance
                if (diff > 0) {
                    this.nextSlide();
                } else {
                    this.prevSlide();
                }
            }
        });
    }
    
    updateSlider() {
        const translateX = -this.currentSlide * 100;
        this.slides.style.transform = `translateX(${translateX}%)`;
        
        // Update indicators
        this.indicators.forEach((indicator, index) => {
            indicator.classList.toggle('slider__indicator--active', index === this.currentSlide);
        });
        
        // Update slide states
        this.slideElements.forEach((slide, index) => {
            slide.classList.toggle('slide--active', index === this.currentSlide);
        });
    }
    
    nextSlide() {
        this.currentSlide = (this.currentSlide + 1) % this.slideElements.length;
        this.updateSlider();
    }
    
    prevSlide() {
        this.currentSlide = (this.currentSlide - 1 + this.slideElements.length) % this.slideElements.length;
        this.updateSlider();
    }
    
    goToSlide(index) {
        this.currentSlide = index;
        this.updateSlider();
    }
    
    startAutoplay() {
        if (this.intervalId) this.stopAutoplay();
        this.intervalId = setInterval(() => this.nextSlide(), this.autoplayInterval);
    }
    
    stopAutoplay() {
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
    }
}

function initSliders() {
    const sliders = document.querySelectorAll('.slider');
    sliders.forEach(slider => {
        new Slider(slider);
    });
}

// ===== TABS =====

function initTabs() {
    console.log('Initializing tabs...');
    const tabContainers = document.querySelectorAll('.tabs');
    console.log('Found tab containers:', tabContainers.length);
    
    tabContainers.forEach((container, index) => {
        console.log(`Processing container ${index}:`, container);
        const tabBtns = container.querySelectorAll('.tabs__btn');
        const tabPanes = document.querySelectorAll('.tab-pane'); // Search globally for tab panes
        
        console.log('Tab buttons found:', tabBtns.length);
        console.log('Tab panes found:', tabPanes.length);
        
        tabBtns.forEach((btn, btnIndex) => {
            console.log(`Adding listener to button ${btnIndex}:`, btn);
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                console.log('Tab button clicked:', btn);
                
                const targetTab = btn.dataset.tab;
                console.log('Target tab:', targetTab);
                
                // Remove active states
                tabBtns.forEach(b => b.classList.remove('tabs__btn--active'));
                tabPanes.forEach(pane => pane.classList.remove('tab-pane--active'));
                
                // Add active states
                btn.classList.add('tabs__btn--active');
                const targetPane = document.getElementById(targetTab); // Search globally
                console.log('Target pane found:', targetPane);
                
                if (targetPane) {
                    targetPane.classList.add('tab-pane--active');
                    console.log('Tab switched successfully to:', targetTab);
                } else {
                    console.error('Target pane not found for:', targetTab);
                }
            });
        });
    });
}

// ===== CRYPTOGRAPHY FUNCTIONS =====

// Caesar cipher
function caesarCipher(text, shift, decrypt = false) {
    if (decrypt) shift = -shift;
    
    return text.replace(/[A-Za-z]/g, (char) => {
        const start = char <= 'Z' ? 65 : 97;
        return String.fromCharCode(((char.charCodeAt(0) - start + shift + 26) % 26) + start);
    });
}

// Vigenere cipher
function vigenereCipher(text, key, decrypt = false) {
    if (!key) return text;
    
    let result = '';
    let keyIndex = 0;
    const upperKey = key.toUpperCase();
    
    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        
        if (/[A-Za-z]/.test(char)) {
            const isUpper = char <= 'Z';
            const charCode = char.toUpperCase().charCodeAt(0) - 65;
            const keyChar = upperKey[keyIndex % upperKey.length].charCodeAt(0) - 65;
            
            let newCharCode;
            if (decrypt) {
                newCharCode = (charCode - keyChar + 26) % 26;
            } else {
                newCharCode = (charCode + keyChar) % 26;
            }
            
            const newChar = String.fromCharCode(newCharCode + 65);
            result += isUpper ? newChar : newChar.toLowerCase();
            keyIndex++;
        } else {
            result += char;
        }
    }
    
    return result;
}

// Simple hash function (for demonstration)
function simpleHash(text, algorithm = 'djb2') {
    let hash = 0;
    
    switch (algorithm) {
        case 'djb2':
            hash = 5381;
            for (let i = 0; i < text.length; i++) {
                hash = ((hash << 5) + hash) + text.charCodeAt(i);
            }
            break;
        case 'sdbm':
            for (let i = 0; i < text.length; i++) {
                hash = text.charCodeAt(i) + (hash << 6) + (hash << 16) - hash;
            }
            break;
        case 'md5':
            hash = 0x811c9dc5;
            for (let i = 0; i < text.length; i++) {
                hash ^= text.charCodeAt(i);
                hash += (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24);
            }
            break;
        case 'sha1':
            hash = 0x67452301;
            for (let i = 0; i < text.length; i++) {
                hash = ((hash << 5) - hash + text.charCodeAt(i)) & 0xffffffff;
            }
            break;
        case 'sha256':
            hash = 0x6a09e667;
            for (let i = 0; i < text.length; i++) {
                const char = text.charCodeAt(i);
                hash = ((hash << 13) ^ (hash >> 19) ^ char) & 0xffffffff;
            }
            break;
        default:
            for (let i = 0; i < text.length; i++) {
                const char = text.charCodeAt(i);
                hash = ((hash << 5) - hash) + char;
                hash = hash & hash; // Convert to 32-bit integer
            }
    }
    
    return Math.abs(hash).toString(16);
}

// ===== INTERACTIVE TOOLS =====

function initCaesarTool() {
    const inputText = document.getElementById('input-text');
    const outputText = document.getElementById('output-text');
    const shiftSlider = document.getElementById('caesar-shift');
    const shiftValue = document.getElementById('shift-value');
    const displayShift = document.getElementById('display-shift');
    const modeRadios = document.querySelectorAll('input[name="mode"]');
    const processBtn = document.getElementById('process-text');
    const clearBtn = document.getElementById('clear-text');
    const swapBtn = document.getElementById('swap-text');
    const copyBtn = document.getElementById('copy-result');
    
    if (!inputText || !outputText) return;
    
    function updateOutput() {
        const text = inputText.value;
        const shift = parseInt(shiftSlider?.value || 3);
        const isDecrypt = document.querySelector('input[name="mode"]:checked')?.value === 'decrypt';
        
        if (text) {
            const result = caesarCipher(text, shift, isDecrypt);
            outputText.value = result;
        } else {
            outputText.value = '';
        }
        
        // Update shift display
        if (shiftValue) shiftValue.textContent = shift;
        if (displayShift) displayShift.textContent = shift;
    }
    
    // Event listeners
    if (shiftSlider) {
        shiftSlider.addEventListener('input', updateOutput);
    }
    
    if (inputText) {
        inputText.addEventListener('input', debounce(updateOutput, 300));
    }
    
    modeRadios.forEach(radio => {
        radio.addEventListener('change', updateOutput);
    });
    
    if (processBtn) {
        processBtn.addEventListener('click', updateOutput);
    }
    
    if (clearBtn) {
        clearBtn.addEventListener('click', () => {
            inputText.value = '';
            outputText.value = '';
        });
    }
    
    if (swapBtn) {
        swapBtn.addEventListener('click', () => {
            const temp = inputText.value;
            inputText.value = outputText.value;
            outputText.value = temp;
            updateOutput();
        });
    }
    
    if (copyBtn) {
        copyBtn.addEventListener('click', () => {
            copyToClipboard(outputText.value);
        });
    }
    
    // Initial update
    updateOutput();
}

function initVigenereTool() {
    const inputText = document.getElementById('v-input-text');
    const outputText = document.getElementById('v-output-text');
    const keyInput = document.getElementById('vigenere-key');
    const keyLength = document.getElementById('key-length');
    const displayKey = document.getElementById('display-key');
    const keyMapping = document.getElementById('key-mapping');
    const modeRadios = document.querySelectorAll('input[name="vigenere-mode"]');
    const generateKeyBtn = document.getElementById('generate-key');
    const processBtn = document.getElementById('v-process-text');
    const clearBtn = document.getElementById('v-clear-text');
    const swapBtn = document.getElementById('v-swap-text');
    const copyBtn = document.getElementById('v-copy-result');
    
    if (!inputText || !outputText || !keyInput) return;
    
    function generateRandomKey(length = 6) {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        let result = '';
        for (let i = 0; i < length; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
    }
    
    function updateKeyMapping(text, key) {
        if (!keyMapping || !text || !key) return;
        
        let mapping = '';
        let keyIndex = 0;
        
        for (let i = 0; i < Math.min(text.length, 20); i++) { // Limit display
            if (/[A-Za-z]/.test(text[i])) {
                mapping += `${text[i].toUpperCase()}→${key[keyIndex % key.length]} `;
                keyIndex++;
            }
        }
        
        keyMapping.textContent = mapping;
    }
    
    function updateOutput() {
        const text = inputText.value;
        const key = keyInput.value.replace(/[^A-Za-z]/g, '').toUpperCase();
        const isDecrypt = document.querySelector('input[name="vigenere-mode"]:checked')?.value === 'decrypt';
        
        if (text && key) {
            const result = vigenereCipher(text, key, isDecrypt);
            outputText.value = result;
            updateKeyMapping(text, key);
        } else {
            outputText.value = '';
            if (keyMapping) keyMapping.textContent = '';
        }
        
        // Update key display
        if (keyLength) keyLength.textContent = key.length;
        if (displayKey) displayKey.textContent = key || 'CRYPTO';
    }
    
    // Event listeners
    if (keyInput) {
        keyInput.addEventListener('input', () => {
            // Filter out non-alphabetic characters
            keyInput.value = keyInput.value.replace(/[^A-Za-z]/g, '').toUpperCase();
            updateOutput();
        });
    }
    
    if (inputText) {
        inputText.addEventListener('input', debounce(updateOutput, 300));
    }
    
    modeRadios.forEach(radio => {
        radio.addEventListener('change', updateOutput);
    });
    
    if (generateKeyBtn) {
        generateKeyBtn.addEventListener('click', () => {
            keyInput.value = generateRandomKey();
            updateOutput();
        });
    }
    
    if (processBtn) {
        processBtn.addEventListener('click', updateOutput);
    }
    
    if (clearBtn) {
        clearBtn.addEventListener('click', () => {
            inputText.value = '';
            outputText.value = '';
            if (keyMapping) keyMapping.textContent = '';
        });
    }
    
    if (swapBtn) {
        swapBtn.addEventListener('click', () => {
            const temp = inputText.value;
            inputText.value = outputText.value;
            outputText.value = temp;
            updateOutput();
        });
    }
    
    if (copyBtn) {
        copyBtn.addEventListener('click', () => {
            copyToClipboard(outputText.value);
        });
    }
    
    // Initial update
    updateOutput();
}

// ===== HISTORY PAGE FEATURES =====

function initHistoryFeatures() {
    initTimelinePeriods();
    initInteractiveTimeline();
}

function initTimelinePeriods() {
    const periodBtns = document.querySelectorAll('.period-btn');
    const periodSections = document.querySelectorAll('.period-section');
    
    if (periodBtns.length === 0) return;
    
    periodBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetPeriod = btn.dataset.period;
            
            // Update button states
            periodBtns.forEach(b => b.classList.remove('period-btn--active'));
            btn.classList.add('period-btn--active');
            
            // Update section states
            periodSections.forEach(section => {
                section.classList.remove('period-section--active');
            });
            
            const targetSection = document.getElementById(targetPeriod);
            if (targetSection) {
                targetSection.classList.add('period-section--active');
                
                // Smooth scroll to section
                targetSection.scrollIntoView({ 
                    behavior: 'smooth', 
                    block: 'start' 
                });
            }
        });
    });
}

function initInteractiveTimeline() {
    const timelineTrack = document.getElementById('timeline-track');
    const timelineHandle = document.getElementById('timeline-handle');
    const eventTitle = document.getElementById('timeline-event-title');
    const eventDescription = document.getElementById('timeline-event-description');
    
    if (!timelineTrack || !timelineHandle) return;
    
    const events = [
        { year: -1900, title: 'Скитала спартанцев', description: 'Первый известный военный шифр в истории человечества' },
        { year: 50, title: 'Шифр Цезаря', description: 'Юлий Цезарь использует простой шифр замещения для военных сообщений' },
        { year: 1466, title: 'Леон Баттиста Альберти', description: 'Создание первого полиалфавитного шифра и шифровального диска' },
        { year: 1863, title: 'Метод Касисски', description: 'Первый научный метод взлома полиалфавитных шифров' },
        { year: 1976, title: 'Диффи-Хеллман', description: 'Революция в криптографии: асимметричное шифрование' },
        { year: 2024, title: 'Постквантовая эра', description: 'Подготовка к квантовым компьютерам и новые алгоритмы' }
    ];
    
    function updateTimelineInfo(position) {
        const year = -1900 + (position / 100) * (2024 - (-1900));
        let closestEvent = events[0];
        let minDistance = Math.abs(year - events[0].year);
        
        events.forEach(event => {
            const distance = Math.abs(year - event.year);
            if (distance < minDistance) {
                minDistance = distance;
                closestEvent = event;
            }
        });
        
        if (eventTitle) eventTitle.textContent = closestEvent.title;
        if (eventDescription) eventDescription.textContent = closestEvent.description;
    }
    
    function handleTimelineInteraction(e) {
        const rect = timelineTrack.getBoundingClientRect();
        const position = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
        
        timelineHandle.style.left = `${position}%`;
        updateTimelineInfo(position);
    }
    
    timelineTrack.addEventListener('click', handleTimelineInteraction);
    
    let isDragging = false;
    timelineHandle.addEventListener('mousedown', (e) => { 
        isDragging = true; 
        e.preventDefault();
    });
    document.addEventListener('mouseup', () => { isDragging = false; });
    document.addEventListener('mousemove', (e) => {
        if (isDragging) {
            handleTimelineInteraction(e);
        }
    });
    
    // Touch support
    timelineHandle.addEventListener('touchstart', (e) => { 
        isDragging = true; 
        e.preventDefault();
    });
    document.addEventListener('touchend', () => { isDragging = false; });
    document.addEventListener('touchmove', (e) => {
        if (isDragging) {
            const touch = e.touches[0];
            const rect = timelineTrack.getBoundingClientRect();
            const position = Math.max(0, Math.min(100, ((touch.clientX - rect.left) / rect.width) * 100));
            
            timelineHandle.style.left = `${position}%`;
            updateTimelineInfo(position);
        }
    });
    
    // Initialize with first event
    updateTimelineInfo(0);
}

// ===== ANIMATIONS =====

function initAnimations() {
    // Intersection Observer for scroll animations
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('animate-slide-up');
            }
        });
    }, observerOptions);
    
    // Observe elements for animation
    const animateElements = document.querySelectorAll('.card, .concept, .slide, .timeline-item');
    animateElements.forEach(el => observer.observe(el));
}

// ===== SMOOTH SCROLLING FOR ANCHOR LINKS =====

function initSmoothScrolling() {
    // Handle all anchor links
    document.addEventListener('click', (e) => {
        const link = e.target.closest('a[href^="#"]');
        if (link) {
            e.preventDefault();
            const targetId = link.getAttribute('href').substring(1);
            const targetElement = document.getElementById(targetId);
            
            if (targetElement) {
                targetElement.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        }
    });
}

// ===== CATEGORY BUTTONS (MODERN PAGE) =====

function initCategoryButtons() {
    const categoryLinks = document.querySelectorAll('.category__btn');
    
    if (categoryLinks.length === 0) {
        return;
    }
    
    categoryLinks.forEach((link) => {
        link.addEventListener('click', () => {
            // Add active state to clicked link
            categoryLinks.forEach(btn => btn.classList.remove('active'));
            link.classList.add('active');
        });
    });
}

// ===== MODERN PAGE TOOLS =====

function initModernPageTools() {
    console.log('Initializing modern page tools...');
    initAESDemo();
    initRSADemo();
    initHashDemo();
}

function initAESDemo() {
    console.log('Initializing AES demo...');
    const aesEncryptBtn = document.getElementById('aes-encrypt');
    const aesPlainInput = document.getElementById('aes-plain');
    const aesKeyInput = document.getElementById('aes-key');
    const aesResultInput = document.getElementById('aes-result');
    
    console.log('AES elements found:', {
        encryptBtn: !!aesEncryptBtn,
        plainInput: !!aesPlainInput,
        keyInput: !!aesKeyInput,
        resultInput: !!aesResultInput
    });
    
    if (!aesEncryptBtn || !aesPlainInput || !aesKeyInput || !aesResultInput) {
        console.warn('AES demo: Some elements not found');
        return;
    }
    
    function simulateAESEncryption() {
        const plaintext = aesPlainInput.value;
        const key = aesKeyInput.value;
        
        if (plaintext && key) {
            // Simple simulation - not real AES
            let result = '';
            for (let i = 0; i < plaintext.length; i++) {
                const char = plaintext.charCodeAt(i) ^ key.charCodeAt(i % key.length);
                result += char.toString(16).padStart(2, '0');
            }
            aesResultInput.value = result.toUpperCase();
            showNotification('AES симуляция выполнена', 'success');
        } else {
            showNotification('Заполните все поля', 'warning');
        }
    }
    
    aesEncryptBtn.addEventListener('click', simulateAESEncryption);
}

function initRSADemo() {
    console.log('Initializing RSA demo...');
    const generateKeysBtn = document.getElementById('generate-rsa-keys');
    const rsaEncryptBtn = document.getElementById('rsa-encrypt');
    const rsaDecryptBtn = document.getElementById('rsa-decrypt');
    const rsaPInput = document.getElementById('rsa-p');
    const rsaQInput = document.getElementById('rsa-q');
    const rsaESelect = document.getElementById('rsa-e');
    const rsaMessageInput = document.getElementById('rsa-message');
    
    console.log('RSA elements found:', {
        generateKeysBtn: !!generateKeysBtn,
        encryptBtn: !!rsaEncryptBtn,
        decryptBtn: !!rsaDecryptBtn,
        pInput: !!rsaPInput,
        qInput: !!rsaQInput,
        eSelect: !!rsaESelect,
        messageInput: !!rsaMessageInput
    });
    
    if (!generateKeysBtn) {
        console.warn('RSA demo: Generate keys button not found');
        return;
    }
    
    let currentKeys = { n: 323, e: 5, d: 173, phi: 288 };
    
    function gcd(a, b) {
        while (b !== 0) {
            const temp = b;
            b = a % b;
            a = temp;
        }
        return a;
    }
    
    function modInverse(a, m) {
        if (gcd(a, m) !== 1) return null;
        
        let m0 = m, x0 = 0, x1 = 1;
        if (m === 1) return 0;
        
        while (a > 1) {
            const q = Math.floor(a / m);
            let t = m;
            m = a % m;
            a = t;
            t = x0;
            x0 = x1 - q * x0;
            x1 = t;
        }
        
        if (x1 < 0) x1 += m0;
        return x1;
    }
    
    function modPow(base, exp, mod) {
        let result = 1;
        base = base % mod;
        while (exp > 0) {
            if (exp % 2 === 1) {
                result = (result * base) % mod;
            }
            exp = Math.floor(exp / 2);
            base = (base * base) % mod;
        }
        return result;
    }
    
    function updateRSADisplay() {
        document.getElementById('rsa-n').textContent = currentKeys.n;
        document.getElementById('rsa-phi').textContent = currentKeys.phi;
        document.getElementById('rsa-d').textContent = currentKeys.d;
        document.getElementById('pub-e').textContent = currentKeys.e;
        document.getElementById('pub-n').textContent = currentKeys.n;
        document.getElementById('priv-d').textContent = currentKeys.d;
        document.getElementById('priv-n').textContent = currentKeys.n;
    }
    
    function generateRSAKeys() {
        const p = parseInt(rsaPInput.value);
        const q = parseInt(rsaQInput.value);
        const e = parseInt(rsaESelect.value);
        
        if (p <= 1 || q <= 1) {
            showNotification('Введите простые числа больше 1', 'error');
            return;
        }
        
        const n = p * q;
        const phi = (p - 1) * (q - 1);
        
        if (gcd(e, phi) !== 1) {
            showNotification('e должно быть взаимно простым с φ(n)', 'error');
            return;
        }
        
        const d = modInverse(e, phi);
        if (!d) {
            showNotification('Не удалось вычислить d', 'error');
            return;
        }
        
        currentKeys = { n, e, d, phi };
        updateRSADisplay();
        showNotification('Ключи RSA сгенерированы', 'success');
    }
    
    function encryptRSA() {
        const message = parseInt(rsaMessageInput.value);
        if (message >= currentKeys.n) {
            showNotification('Сообщение должно быть меньше n', 'error');
            return;
        }
        
        const ciphertext = modPow(message, currentKeys.e, currentKeys.n);
        document.getElementById('rsa-ciphertext').textContent = ciphertext;
        showNotification('Сообщение зашифровано', 'success');
    }
    
    function decryptRSA() {
        const ciphertext = parseInt(document.getElementById('rsa-ciphertext').textContent);
        if (isNaN(ciphertext)) {
            showNotification('Сначала зашифруйте сообщение', 'warning');
            return;
        }
        
        const plaintext = modPow(ciphertext, currentKeys.d, currentKeys.n);
        document.getElementById('rsa-plaintext').textContent = plaintext;
        showNotification('Сообщение расшифровано', 'success');
    }
    
    generateKeysBtn.addEventListener('click', generateRSAKeys);
    if (rsaEncryptBtn) rsaEncryptBtn.addEventListener('click', encryptRSA);
    if (rsaDecryptBtn) rsaDecryptBtn.addEventListener('click', decryptRSA);
    
    // Initialize display
    updateRSADisplay();
}

function initHashDemo() {
    console.log('Initializing Hash demo...');
    const computeHashesBtn = document.getElementById('compute-hashes');
    const hashInput = document.getElementById('hash-input');
    const analyzeAvalancheBtn = document.getElementById('analyze-avalanche');
    const avalancheInput1 = document.getElementById('avalanche-input1');
    const avalancheInput2 = document.getElementById('avalanche-input2');
    
    console.log('Hash elements found:', {
        computeHashesBtn: !!computeHashesBtn,
        hashInput: !!hashInput,
        analyzeAvalancheBtn: !!analyzeAvalancheBtn,
        avalancheInput1: !!avalancheInput1,
        avalancheInput2: !!avalancheInput2
    });
    
    if (!computeHashesBtn || !hashInput) {
        console.warn('Hash demo: Required elements not found');
        return;
    }
    
    function computeHashes() {
        const text = hashInput.value;
        if (!text) {
            showNotification('Введите текст для хеширования', 'warning');
            return;
        }
        
        // Simulated hash outputs (not real cryptographic hashes)
        const md5Output = document.getElementById('md5-output');
        const sha1Output = document.getElementById('sha1-output');
        const sha256Output = document.getElementById('sha256-output');
        
        if (md5Output) md5Output.textContent = simpleHash(text, 'md5').padStart(32, '0');
        if (sha1Output) sha1Output.textContent = simpleHash(text, 'sha1').padStart(40, '0');
        if (sha256Output) sha256Output.textContent = simpleHash(text, 'sha256').padStart(64, '0');
        
        showNotification('Хеши вычислены', 'success');
    }
    
    function analyzeAvalanche() {
        if (!avalancheInput1 || !avalancheInput2) return;
        
        const text1 = avalancheInput1.value;
        const text2 = avalancheInput2.value;
        
        if (!text1 || !text2) {
            showNotification('Заполните оба поля', 'warning');
            return;
        }
        
        const hash1 = simpleHash(text1, 'sha256').padStart(64, '0');
        const hash2 = simpleHash(text2, 'sha256').padStart(64, '0');
        
        document.getElementById('avalanche-hash1').textContent = hash1;
        document.getElementById('avalanche-hash2').textContent = hash2;
        
        // Calculate differences
        let charDiff = 0;
        for (let i = 0; i < Math.min(text1.length, text2.length); i++) {
            if (text1[i] !== text2[i]) charDiff++;
        }
        charDiff += Math.abs(text1.length - text2.length);
        
        let bitDiff = 0;
        for (let i = 0; i < hash1.length; i++) {
            if (hash1[i] !== hash2[i]) bitDiff++;
        }
        
        const diffPercent = ((bitDiff / hash1.length) * 100).toFixed(1);
        
        document.getElementById('char-diff').textContent = charDiff;
        document.getElementById('bit-diff').textContent = bitDiff;
        document.getElementById('diff-percent').textContent = diffPercent;
        
        showNotification('Лавинный эффект проанализирован', 'success');
    }
    
    computeHashesBtn.addEventListener('click', computeHashes);
    if (analyzeAvalancheBtn) analyzeAvalancheBtn.addEventListener('click', analyzeAvalanche);
}

// ===== INITIALIZATION =====

function initApp() {
    console.log('=== Starting CryptoLab App Initialization ===');
    console.log('Current page URL:', window.location.pathname);
    console.log('Document ready state:', document.readyState);
    
    // Initialize theme
    console.log('1. Initializing theme...');
    initTheme();
    
    // Initialize navigation
    console.log('2. Initializing navigation...');
    initNavigation();
    
    // Initialize interactive elements
    console.log('3. Initializing interactive elements...');
    initSliders();
    initTabs();
    initAnimations();
    initSmoothScrolling();
    
    // Initialize category buttons on modern.html
    console.log('4. Checking for category buttons...');
    const categoryButtons = document.querySelectorAll('.category__btn');
    console.log('Category buttons found:', categoryButtons.length);
    if (categoryButtons.length > 0) {
        console.log('Initializing category buttons...');
        initCategoryButtons();
    }
    
    // Initialize modern page tools
    console.log('5. Checking for modern page tools...');
    const aesBtn = document.querySelector('#aes-encrypt');
    const rsaBtn = document.querySelector('#generate-rsa-keys');
    const hashBtn = document.querySelector('#compute-hashes');
    
    console.log('Modern page elements check:', {
        aesBtn: !!aesBtn,
        rsaBtn: !!rsaBtn,
        hashBtn: !!hashBtn
    });
    
    if (aesBtn || rsaBtn || hashBtn) {
        console.log('Initializing modern page tools...');
        initModernPageTools();
    } else {
        console.log('No modern page tools found - probably not on modern.html');
    }
    
    // Initialize page-specific features
    console.log('6. Checking for Caesar tool...');
    if (document.querySelector('#input-text')) {
        console.log('Initializing Caesar tool...');
        initCaesarTool();
    }
    
    console.log('7. Checking for Vigenere tool...');
    if (document.querySelector('#v-input-text')) {
        console.log('Initializing Vigenere tool...');
        initVigenereTool();
    }
    
    console.log('8. Checking for history features...');
    if (document.querySelector('.period-btn') || document.querySelector('#timeline-track')) {
        console.log('Initializing history features...');
        initHistoryFeatures();
    }
    
    // Initialize demo on homepage
    console.log('9. Checking for homepage demo...');
    if (document.querySelector('#demo-text')) {
        console.log('Initializing homepage demo...');
        initHomepageDemo();
    }
    
    console.log('=== CryptoLab App Initialization Complete ===');
}

function initHomepageDemo() {
    const demoText = document.getElementById('demo-text');
    const demoResult = document.getElementById('demo-result');
    
    if (!demoText || !demoResult) return;
    
    // Animate demo text periodically
    const examples = [
        { text: 'HELLO WORLD', result: 'KHOOR ZRUOG', shift: 3 },
        { text: 'CRYPTOGRAPHY', result: 'FUBSWRJUDSKB', shift: 3 },
        { text: 'SECRET MESSAGE', result: 'VHFUHW PHVVDJH', shift: 3 },
        { text: 'ANCIENT CIPHER', result: 'DQFLHQW FLSKHU', shift: 3 }
    ];
    
    let currentExample = 0;
    
    function updateDemo() {
        const example = examples[currentExample];
        demoText.textContent = example.text;
        demoResult.textContent = example.result;
        currentExample = (currentExample + 1) % examples.length;
    }
    
    // Update demo every 4 seconds
    setInterval(updateDemo, 4000);
}

// ===== START APPLICATION =====

// Add immediate console log to verify script is loading
console.log('🔥 CryptoLab Script Loaded Successfully!');
console.log('Script loading time:', new Date().toLocaleTimeString());

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    console.log('DOM is still loading, waiting for DOMContentLoaded...');
    document.addEventListener('DOMContentLoaded', initApp);
} else {
    console.log('DOM already ready, initializing immediately...');
    initApp();
}

// Add CSS for notifications
const style = document.createElement('style');
style.textContent = `
    .notification {
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    }
    
    .notification--success { background: #28a745 !important; }
    .notification--error { background: #dc3545 !important; }
    .notification--warning { background: #ffc107 !important; color: #212529 !important; }
    .notification--info { background: #17a2b8 !important; }
`;
document.head.appendChild(style);
