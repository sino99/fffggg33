document.addEventListener("DOMContentLoaded", function() {
  // ========== ИНИЦИАЛИЗАЦИЯ ПЕРЕМЕННЫХ ==========
  const header = document.querySelector(".header");
  const menuTabs = document.querySelectorAll(".menu-tab");
  const menuItems = document.querySelectorAll(".menu-item");
  const cartModal = document.getElementById("cartModal");
  const cartItemsContainer = document.getElementById("cartItems");
  const cartTotalPrice = document.getElementById("cartTotalPrice");
  const orderTotal = document.getElementById("orderTotal");
  const closeModal = document.querySelector(".close-modal");
  const cartIcon = document.querySelectorAll(".cart-icon");
  const cartCount = document.querySelector(".cart-count");
  const checkoutForm = document.getElementById("checkoutForm");
  const orderTypeBtns = document.querySelectorAll(".order-type-btn");
  const addressGroup = document.getElementById("addressGroup");
  const pickupGroup = document.getElementById("pickupGroup");
  const paymentMethods = document.querySelectorAll(".payment-method");
  const submitOrder = document.getElementById("submitOrder");
  const searchIcon = document.getElementById("searchIcon");
  const searchInput = document.getElementById("searchInput");
  const searchResults = document.getElementById("searchResults");
  const scrollToTopBtn = document.getElementById("scrollToTop");
  const phoneInput = document.getElementById("phone");
  const openCartButtons = document.querySelectorAll(".open-cart");
  const orderDeliveryButtons = document.querySelectorAll(".order-delivery");
  const compactLanguageBtn = document.getElementById('compactLanguageBtn');
  const compactLanguageDropdown = document.getElementById('compactLanguageDropdown');
  const compactLanguageItems = document.querySelectorAll('.compact-language-item');
  const compactLanguageSelector = document.querySelector('.compact-language-selector');

  let cart = [];
  let totalPrice = 0;
  let orderType = "delivery";
  let paymentMethod = "cash";
  let isSearchOpen = false;
  
  // ========== ОПТИМИЗИРОВАННЫЙ ПОИСК ==========
  // Кэшируем данные о товарах для быстрого поиска
  let productsCache = [];
  let searchTimeout = null;
  
  // Создаем оверлей для закрытия поиска
  const searchOverlay = document.createElement('div');
  searchOverlay.className = 'search-overlay';
  document.body.appendChild(searchOverlay);
  
  // Инициализируем кэш товаров
  function initProductsCache() {
    productsCache = Array.from(menuItems).map(item => {
      const name = item.querySelector(".menu-item-name").textContent;
      const description = item.querySelector(".menu-item-description").textContent;
      const category = item.querySelector(".menu-item-category").textContent;
      const price = item.querySelector(".menu-item-price").textContent;
      const image = item.querySelector(".menu-item-img").style.backgroundImage.slice(5, -2);
      
      // Создаем строку для быстрого поиска
      const searchString = `${name} ${description} ${category}`.toLowerCase();
      
      return {
        element: item,
        name: name,
        category: category,
        price: price,
        image: image,
        searchString: searchString,
        nameLower: name.toLowerCase(),
        categoryLower: category.toLowerCase()
      };
    });
  }
  
  // Быстрый поиск по кэшу
  function fastSearch(query) {
    const startTime = performance.now();
    const queryLower = query.toLowerCase();
    const queryWords = queryLower.split(' ').filter(word => word.length > 1);
    
    if (queryWords.length === 0) return [];
    
    const results = productsCache.filter(product => {
      // Быстрая проверка: сначала по названию
      if (product.nameLower.includes(queryLower)) {
        return true;
      }
      
      // Затем по категории
      if (product.categoryLower.includes(queryLower)) {
        return true;
      }
      
      // Если короткий запрос (меньше 3 символов), ищем только по началу слов
      if (query.length < 3) {
        return product.searchString.includes(queryLower);
      }
      
      // Для длинных запросов проверяем все слова
      return queryWords.every(word => product.searchString.includes(word));
    });
    
    const endTime = performance.now();
    console.log(`Поиск занял ${(endTime - startTime).toFixed(2)} мс, найдено ${results.length} товаров`);
    
    return results;
  }

  // Открытие/закрытие поиска с оптимизацией
  if (searchIcon) {
    searchIcon.addEventListener('click', function(e) {
      e.stopPropagation();
      if (!isSearchOpen) {
        openSearch();
      } else {
        closeSearch();
      }
    });

    if (searchInput) {
      searchInput.addEventListener('click', function(e) {
        e.stopPropagation();
      });

      // Оптимизированный поиск с debounce
      searchInput.addEventListener('input', function() {
        const searchTerm = this.value.trim();
        
        // Очищаем предыдущий таймер
        if (searchTimeout) {
          clearTimeout(searchTimeout);
        }
        
        // Закрываем результаты если пустой запрос
        if (searchTerm.length === 0) {
          searchResults.classList.remove('active');
          return;
        }
        
        // Устанавливаем новый таймер с задержкой 100мс
        searchTimeout = setTimeout(() => {
          performSearch(searchTerm);
        }, 100);
      });
      
      // Поиск при нажатии Enter
      searchInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
          const searchTerm = this.value.trim();
          if (searchTerm.length > 0) {
            if (searchTimeout) {
              clearTimeout(searchTimeout);
            }
            performSearch(searchTerm);
          }
        }
      });
    }
  }

  // Выполнение поиска
  function performSearch(searchTerm) {
    // Очищаем предыдущие результаты
    searchResults.innerHTML = '';
    
    if (searchTerm.length < 2) {
      searchResults.classList.remove('active');
      return;
    }
    
    const matchingItems = fastSearch(searchTerm);
    
    // Отображаем результаты
    if (matchingItems.length > 0) {
      searchResults.classList.add('active');
      
      // Ограничиваем количество результатов для производительности
      const displayItems = matchingItems.slice(0, 20);
      
      displayItems.forEach(item => {
        const resultItem = createSearchResultItem(item);
        searchResults.appendChild(resultItem);
      });
      
      // Обновляем высоту контейнера
      const maxHeight = Math.min(matchingItems.length * 64, 400);
      searchResults.style.maxHeight = maxHeight + 'px';
      searchResults.style.overflowY = matchingItems.length > 6 ? 'auto' : 'hidden';
    } else {
      showNoResults(searchTerm);
    }
  }

  // Создание элемента результата поиска
  function createSearchResultItem(item) {
    const resultItem = document.createElement('div');
    resultItem.className = 'search-result-item';
    
    // Проверяем, есть ли изображение
    const imgHtml = item.image && item.image !== 'undefined' && !item.image.includes('undefined')
      ? `<img src="${item.image}" alt="${item.name}" class="search-result-img" 
           onerror="this.style.display='none'">`
      : '<div class="search-result-img" style="background: #f5f5f5;"></div>';
    
    resultItem.innerHTML = `
      ${imgHtml}
      <div class="search-result-content">
        <div class="search-result-name">${item.name}</div>
        <div class="search-result-category">${item.category}</div>
      </div>
      <div class="search-result-price">${item.price}</div>
    `;
    
    resultItem.addEventListener('click', function() {
      selectSearchResult(item);
    });
    
    return resultItem;
  }

  // Обработка выбора результата поиска
  function selectSearchResult(item) {
    closeSearch();
    
    // Находим категорию товара
    const category = item.category;
    const tabs = document.querySelectorAll('.menu-tab');
    let targetTab = null;
    
    // Быстрый поиск нужной вкладки
    for (let tab of tabs) {
      const tabText = tab.textContent.trim();
      if (tabText === category || 
          (category.includes('хот') && tabText.includes('хот')) ||
          (category.includes('соус') && tabText.includes('соус')) ||
          (category.includes('бургер') && tabText.includes('бургер'))) {
        targetTab = tab;
        break;
      }
    }
    
    // Переключаем на нужную категорию
    if (targetTab && !targetTab.classList.contains('active')) {
      targetTab.click();
      
      // Ждем пока товары отобразятся и выделяем товар
      setTimeout(() => {
        highlightAndScrollToItem(item.element);
      }, 300);
    } else {
      highlightAndScrollToItem(item.element);
    }
  }

  // Улучшенное выделение и скроллинг к товару
  function highlightAndScrollToItem(itemElement) {
    // Убираем подсветку у всех товаров
    document.querySelectorAll('.menu-item').forEach(item => {
      item.classList.remove('highlighted');
    });
    
    // Добавляем мощное выделение
    itemElement.classList.add('highlighted');
    
    // Добавляем дополнительные классы для более яркого выделения
    itemElement.style.zIndex = '100';
    itemElement.style.position = 'relative';
    
    // Создаем эффект пульсации
    const pulseEffect = document.createElement('div');
    pulseEffect.className = 'pulse-effect';
    pulseEffect.style.cssText = `
      position: absolute;
      top: -5px;
      left: -5px;
      right: -5px;
      bottom: -5px;
      border: 3px solid #ff0000;
      border-radius: 12px;
      animation: pulse 2s ease-out;
      pointer-events: none;
      z-index: 99;
    `;
    
    // Добавляем стили для пульсации
    const style = document.createElement('style');
    style.textContent = `
      @keyframes pulse {
        0% {
          transform: scale(1);
          opacity: 0.8;
          border-color: #ff0000;
        }
        50% {
          transform: scale(1.05);
          opacity: 0.4;
          border-color: #ff6666;
        }
        100% {
          transform: scale(1);
          opacity: 0;
          border-color: #ff0000;
        }
      }
      
      .menu-item.highlighted {
        animation: highlightItem 2s ease-out !important;
        box-shadow: 0 0 0 3px #ff0000, 0 0 20px rgba(255, 0, 0, 0.3) !important;
        transform: scale(1.02) !important;
        transition: all 0.3s ease !important;
      }
      
      @keyframes highlightItem {
        0%, 100% {
          box-shadow: 0 0 0 3px #ff0000, 0 0 20px rgba(255, 0, 0, 0.3);
        }
        50% {
          box-shadow: 0 0 0 5px #ff0000, 0 0 30px rgba(255, 0, 0, 0.5);
        }
      }
    `;
    
    if (!document.querySelector('#pulse-styles')) {
      style.id = 'pulse-styles';
      document.head.appendChild(style);
    }
    
    itemElement.appendChild(pulseEffect);
    
    // Плавный скролл к элементу
    const elementRect = itemElement.getBoundingClientRect();
    const absoluteElementTop = elementRect.top + window.pageYOffset;
    const middle = absoluteElementTop - (window.innerHeight / 2) + (elementRect.height / 2);
    
    window.scrollTo({
      top: middle,
      behavior: 'smooth'
    });
    
    // Убираем выделение через 2 секунды
    setTimeout(() => {
      itemElement.classList.remove('highlighted');
      itemElement.style.zIndex = '';
      itemElement.style.position = '';
      if (pulseEffect.parentNode) {
        pulseEffect.remove();
      }
    }, 2000);
  }

  // Показать сообщение "ничего не найдено"
  function showNoResults(searchTerm) {
    searchResults.classList.add('active');
    const currentLang = document.documentElement.lang || 'ru';
    const noResultsText = {
      ru: "Ничего не найдено",
      en: "Nothing found",
      tg: "Чизе ёфт нашуд",
      zh: "未找到结果"
    }[currentLang] || "Ничего не найдено";
    
    searchResults.innerHTML = `
      <div class="no-results">
        <i class="fas fa-search"></i>
        <div>${noResultsText}</div>
        <small>По запросу: "${searchTerm}"</small>
      </div>
    `;
    searchResults.style.maxHeight = '120px';
  }

  // Функция открытия поиска
  function openSearch() {
    if (searchInput) {
      searchInput.classList.add('active');
      searchInput.focus();
      isSearchOpen = true;
      searchOverlay.classList.add('active');
      
      // Предзагрузка кэша при открытии поиска
      if (productsCache.length === 0) {
        initProductsCache();
      }
    }
  }

  // Функция закрытия поиска
  function closeSearch() {
    if (searchInput) {
      searchInput.classList.remove('active');
      searchInput.value = '';
      searchResults.classList.remove('active');
      isSearchOpen = false;
      searchOverlay.classList.remove('active');
      
      // Очищаем таймер
      if (searchTimeout) {
        clearTimeout(searchTimeout);
        searchTimeout = null;
      }
      
      // Быстро очищаем результаты
      searchResults.innerHTML = '';
    }
  }

  // Закрытие при клике на оверлей
  searchOverlay.addEventListener('click', closeSearch);

  // Закрытие при нажатии ESC
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && isSearchOpen) {
      closeSearch();
    }
  });

  // ========== ОПТИМИЗИРОВАННЫЙ ПОИСК КОНЕЦ ==========

  // ========== ИЗМЕНЕНИЕ ШАПКИ ПРИ СКРОЛЛЕ ==========
  function checkScroll() {
    if (window.scrollY > 100) {
      header.classList.add("scrolled");
    } else {
      header.classList.remove("scrolled");
    }
  }

  checkScroll();
  window.addEventListener("scroll", checkScroll);

  // ========== ОПТИМИЗИРОВАННЫЕ ТАБЫ МЕНЮ ==========
  function animateItems(items) {
    items.forEach((item, index) => {
      setTimeout(() => {
        item.classList.add("show");
      }, index * 30); // Уменьшили задержку для скорости
    });
  }

  function filterMenu(category) {
    // Быстрое скрытие всех элементов
    menuItems.forEach(item => {
      item.style.display = "none";
      item.classList.remove("show");
    });

    // Быстрая фильтрация
    let itemsToShow = [];
    
    if (category === "Все" || category === "All" || category === "Ҳама" || category === "所有") {
      itemsToShow = Array.from(menuItems);
    } else {
      itemsToShow = Array.from(menuItems).filter(item => {
        const itemCategory = item.querySelector(".menu-item-category").textContent.trim();
        return itemCategory === category;
      });
    }

    // Быстрое отображение
    itemsToShow.forEach(item => {
      item.style.display = "block";
    });

    // Анимация с задержкой для производительности
    setTimeout(() => {
      animateItems(itemsToShow);
    }, 10);
    
    // Прокрутка на мобильных
    if (window.innerWidth <= 768 && itemsToShow.length > 0) {
      setTimeout(() => {
        document.querySelector('#menu').scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        });
      }, 100);
    }
  }

  menuTabs.forEach(tab => {
    tab.addEventListener("click", function() {
      menuTabs.forEach(t => t.classList.remove("active"));
      this.classList.add("active");

      const category = this.textContent.trim();
      filterMenu(category);
    });
  });

  // Инициализация меню
  setTimeout(() => {
    menuItems.forEach(item => {
      item.style.display = "block";
    });
    animateItems(menuItems);
  }, 300);

  // ========== ПЛАВНАЯ ПРОКРУТКА ==========
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener("click", function(e) {
      e.preventDefault();
      if (this.getAttribute("href") === "#") return;

      const targetElement = document.querySelector(this.getAttribute("href"));
      if (targetElement) {
        window.scrollTo({
          top: targetElement.offsetTop - 80,
          behavior: "smooth"
        });
      }
    });
  });

  // ========== ОПТИМИЗИРОВАННАЯ КОРЗИНА ==========
  cartIcon.forEach(icon => {
    icon.addEventListener("click", function(e) {
      e.preventDefault();
      updateCartModal();
      cartModal.style.display = "flex";
      document.body.style.overflow = "hidden";
    });
  });

  if (closeModal) {
    closeModal.addEventListener("click", function() {
      cartModal.style.display = "none";
      document.body.style.overflow = "auto";
    });
  }

  window.addEventListener("click", function(e) {
    if (e.target === cartModal) {
      cartModal.style.display = "none";
      document.body.style.overflow = "auto";
    }
  });

  // Выбор типа заказа
  orderTypeBtns.forEach(btn => {
    btn.addEventListener("click", function() {
      orderTypeBtns.forEach(b => b.classList.remove("active"));
      this.classList.add("active");
      orderType = this.dataset.type;

      if (orderType === "delivery") {
        addressGroup.style.display = "block";
        pickupGroup.style.display = "none";
      } else {
        addressGroup.style.display = "none";
        pickupGroup.style.display = "block";
      }
    });
  });

  // Выбор способа оплаты
  paymentMethods.forEach(method => {
    method.addEventListener("click", function() {
      paymentMethods.forEach(m => m.classList.remove("active"));
      this.classList.add("active");
      paymentMethod = this.dataset.method;
    });
  });

  // Обновление корзины
  function updateCartModal() {
    cartItemsContainer.innerHTML = "";
    totalPrice = 0;

    if (cart.length === 0) {
      const currentLang = document.documentElement.lang || 'ru';
      const emptyCartText = {
        ru: "Ваша корзина пуста",
        en: "Your cart is empty",
        tg: "Корзинаи шумо холӣ",
        zh: "您的购物车是空的"
      }[currentLang] || "Ваша корзина пуста";
      
      cartItemsContainer.innerHTML = `<div class="empty-cart">${emptyCartText}</div>`;
      cartTotalPrice.textContent = "0 TJS";
      orderTotal.textContent = "0 TJS";
      submitOrder.disabled = true;
      return;
    }

    // Быстрое создание элементов корзины
    const fragment = document.createDocumentFragment();
    
    cart.forEach((item, index) => {
      const cartItemElement = document.createElement("div");
      cartItemElement.className = "cart-item";
      cartItemElement.innerHTML = `
        <div class="cart-item-info">
          <div class="cart-item-name">${item.name}</div>
          <div class="cart-item-price">${item.price} TJS</div>
        </div>
        <div class="cart-item-quantity">
          <button class="quantity-btn minus" data-index="${index}">-</button>
          <span class="quantity-value">${item.quantity}</span>
          <button class="quantity-btn plus" data-index="${index}">+</button>
        </div>
        <div class="remove-item" data-index="${index}">
          <i class="fas fa-trash"></i>
        </div>
      `;
      fragment.appendChild(cartItemElement);
      totalPrice += item.price * item.quantity;
    });

    cartItemsContainer.appendChild(fragment);
    cartTotalPrice.textContent = `${totalPrice} TJS`;
    orderTotal.textContent = `${totalPrice} TJS`;
    submitOrder.disabled = false;

    // Делегирование событий для производительности
    cartItemsContainer.addEventListener('click', function(e) {
      const target = e.target;
      const index = target.closest('[data-index]')?.dataset.index;
      
      if (!index) return;
      
      if (target.classList.contains('minus') || target.closest('.minus')) {
        if (cart[index].quantity > 1) {
          cart[index].quantity--;
        } else {
          cart.splice(index, 1);
        }
        updateCart();
      } else if (target.classList.contains('plus') || target.closest('.plus')) {
        cart[index].quantity++;
        updateCart();
      } else if (target.classList.contains('remove-item') || target.closest('.remove-item')) {
        cart.splice(index, 1);
        updateCart();
      }
    });
  }

  function updateCart() {
    let count = cart.reduce((sum, item) => sum + item.quantity, 0);
    cartCount.textContent = count;
    updateCartModal();
    localStorage.setItem("cart", JSON.stringify(cart));
  }

  function loadCart() {
    const savedCart = localStorage.getItem("cart");
    if (savedCart) {
      cart = JSON.parse(savedCart);
      updateCart();
    }
  }

  function showToast(message, type = "success") {
    const toastContainer = document.getElementById("toastContainer");
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <i class="fas fa-${type === "success" ? "check" : type === "error" ? "times" : "exclamation"}"></i>
      <span>${message}</span>
    `;
    toastContainer.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
  }

  // Отправка заказа
  if (checkoutForm) {
    checkoutForm.addEventListener("submit", function(e) {
      e.preventDefault();
      if (!phoneInput.checkValidity()) {
        showToast("Введите корректный номер телефона (9 цифр)", "error");
        phoneInput.focus();
        return;
      }

      // Быстрая отправка через fetch без лишних проверок
      const formData = {
        name: document.getElementById("name").value,
        phone: "+992" + document.getElementById("phone").value,
        type: orderType === "delivery" ? "Доставка" : "Самовывоз",
        address: orderType === "delivery" 
          ? document.getElementById("address").value 
          : document.getElementById("pickupLocation").value,
        payment: paymentMethod,
        comment: document.getElementById("comments").value || "нет",
        cart: cart,
        total: totalPrice
      };

      showToast("Отправляем заказ...", "warning");

      // Имитация быстрой отправки (замените на реальный запрос)
      setTimeout(() => {
        showToast("Заказ успешно оформлен!", "success");
        cart = [];
        updateCart();
        cartModal.style.display = "none";
        document.body.style.overflow = "auto";
        checkoutForm.reset();
      }, 1000);
    });
  }

  // ========== ДОБАВЛЕНИЕ ТОВАРОВ В КОРЗИНУ ==========
  const addButtons = document.querySelectorAll(".menu-item-btn");

  addButtons.forEach(button => {
    button.addEventListener("click", function() {
      const productCard = this.closest(".menu-item");
      const productName = productCard.querySelector(".menu-item-name").textContent;
      const productPrice = parseFloat(productCard.querySelector(".menu-item-price").textContent);

      const existingItem = cart.find(item => item.name === productName);
      
      if (existingItem) {
        existingItem.quantity++;
      } else {
        cart.push({
          name: productName,
          price: productPrice,
          quantity: 1,
          img: productCard.querySelector(".menu-item-img").style.backgroundImage.slice(5, -2)
        });
      }

      // Быстрая анимация
      this.style.transform = "scale(1.3)";
      setTimeout(() => this.style.transform = "", 200);
      
      showToast(`${productName} добавлен в корзину`);
      updateCart();
    });
  });

  // ========== КНОПКА "НАВЕРХ" ==========
  if (scrollToTopBtn) {
    window.addEventListener("scroll", function() {
      scrollToTopBtn.style.display = window.pageYOffset > 300 ? "flex" : "none";
    });

    scrollToTopBtn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  // ========== МАСКА ДЛЯ ТЕЛЕФОНА ==========
  if (phoneInput) {
    phoneInput.addEventListener("input", function() {
      this.value = this.value.replace(/\D/g, "").slice(0, 9);
    });
  }

  // ========== ОТКРЫТИЕ КОРЗИНЫ ==========
  openCartButtons.forEach(button => {
    button.addEventListener("click", function(e) {
      e.preventDefault();
      updateCartModal();
      cartModal.style.display = "flex";
      document.body.style.overflow = "hidden";
    });
  });

  orderDeliveryButtons.forEach(button => {
    button.addEventListener("click", function(e) {
      e.preventDefault();
      if (cart.length === 0) {
        showToast("Добавьте товары в корзину", "warning");
        document.querySelector("#menu")?.scrollIntoView({ behavior: "smooth" });
      } else {
        updateCartModal();
        cartModal.style.display = "flex";
        document.body.style.overflow = "hidden";
      }
    });
  });
  
  // ========== ЯЗЫКОВОЙ СЕЛЕКТОР ==========
  if (compactLanguageBtn && compactLanguageDropdown) {
    compactLanguageBtn.addEventListener('click', function(e) {
      e.stopPropagation();
      compactLanguageSelector.classList.toggle('active');
    });
    
    compactLanguageItems.forEach(item => {
      item.addEventListener('click', function() {
        const lang = this.dataset.lang;
        compactLanguageItems.forEach(i => i.classList.remove('active'));
        this.classList.add('active');
        
        if (window.switchLanguage) {
          window.switchLanguage(lang);
        } else {
          document.documentElement.lang = lang;
          localStorage.setItem('preferredLanguage', lang);
          location.reload();
        }
      });
    });
    
    document.addEventListener('click', (e) => {
      if (!compactLanguageSelector.contains(e.target)) {
        compactLanguageSelector.classList.remove('active');
      }
    });
  }

  // ========== ОПТИМИЗАЦИЯ ДЛЯ МОБИЛЬНЫХ ==========
  function optimizeForMobile() {
    // Ленивая загрузка изображений
    if ('IntersectionObserver' in window && window.innerWidth <= 768) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const img = entry.target;
            const bg = img.style.backgroundImage;
            if (bg && bg !== 'none') {
              img.dataset.src = bg.slice(5, -2);
              img.style.backgroundImage = 'none';
            }
          }
        });
      }, { threshold: 0.1 });
      
      document.querySelectorAll('.menu-item-img').forEach(img => observer.observe(img));
    }
  }

  // ========== ИНИЦИАЛИЗАЦИЯ ==========
  loadCart();
  optimizeForMobile();
  
  // Предзагрузка кэша при простое
  setTimeout(initProductsCache, 1000);
  
  // Стили для улучшенного выделения
  const highlightStyles = document.createElement('style');
  highlightStyles.textContent = `
    .menu-item-btn {
      transition: transform 0.2s ease !important;
    }
    
    .search-result-item {
      cursor: pointer;
      transition: all 0.2s ease !important;
    }
    
    .search-result-item:hover {
      background-color: rgba(157, 46, 51, 0.1) !important;
      transform: translateX(5px) !important;
    }
    
    /* Улучшенная анимация для кнопки добавления */
    @keyframes quickAdd {
      0% { transform: scale(1); }
      50% { transform: scale(1.2); background-color: #c0392b; }
      100% { transform: scale(1); }
    }
    
    .menu-item-btn:active {
      animation: quickAdd 0.3s ease;
    }
  `;
  document.head.appendChild(highlightStyles);
});