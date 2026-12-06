/* ==========================================================================
   Свадебное приглашение — ванильный JS.
   Комментарии на русском. Без библиотек и без вывода ошибок в консоль.
   ========================================================================== */

(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     Обратный отсчёт.
     Целевая дата: 25 декабря 2026, 12:00 во времени устройства гостя.
     ------------------------------------------------------------------------ */
  var targetDate = new Date('2026-12-25T12:00:00');
  var countdownGrid = document.getElementById('countdown-grid');
  var countdownDone = document.getElementById('countdown-done');
  var countdownHeading = document.getElementById('countdown-heading');
  var cdDays = document.getElementById('cd-days');
  var cdHours = document.getElementById('cd-hours');
  var cdMinutes = document.getElementById('cd-minutes');
  var cdSeconds = document.getElementById('cd-seconds');
  var countdownTimer = null;

  function pad2(value) {
    return String(value).padStart(2, '0');
  }

  function updateCountdown() {
    var diff = targetDate.getTime() - Date.now();

    if (diff <= 0) {
      if (countdownGrid) countdownGrid.hidden = true;
      if (countdownDone) countdownDone.hidden = false;
      if (countdownHeading) countdownHeading.hidden = true;
      if (countdownTimer) {
        clearInterval(countdownTimer);
        countdownTimer = null;
      }
      return;
    }

    var days = Math.floor(diff / 86400000);
    var hours = Math.floor((diff % 86400000) / 3600000);
    var minutes = Math.floor((diff % 3600000) / 60000);
    var seconds = Math.floor((diff % 60000) / 1000);

    if (cdDays) cdDays.textContent = String(days);
    if (cdHours) cdHours.textContent = pad2(hours);
    if (cdMinutes) cdMinutes.textContent = pad2(minutes);
    if (cdSeconds) cdSeconds.textContent = pad2(seconds);
  }

  updateCountdown();
  countdownTimer = setInterval(updateCountdown, 1000);

  /* ------------------------------------------------------------------------
     Параллакс шёлковых стыков.
     Коэффициент 0.35 от scrollY, сглаживание через requestAnimationFrame.
     Сдвиг ограничен, чтобы стык не уходил слишком далеко от шва.
     ------------------------------------------------------------------------ */
  var silkJoints = Array.prototype.slice.call(document.querySelectorAll('.silk-joint'));
  var parallaxTicking = false;
  var PARALLAX_FACTOR = 0.35;

  function updateParallax() {
    var scrollY = window.scrollY || window.pageYOffset || 0;

    silkJoints.forEach(function (joint) {
      var img = joint.querySelector('.silk-img');
      if (!img) return;

      // Позиция шва в документе. Контейнер стыка имеет нулевую высоту.
      var seamY = joint.getBoundingClientRect().top + scrollY;
      var localScroll = scrollY - seamY;
      var shift = localScroll * PARALLAX_FACTOR;

      // Ограничиваем сдвиг долей высоты самой картинки, чтобы не ломать верстку.
      var maxShift = Math.max(36, (img.offsetHeight || 160) * 0.25);
      if (shift > maxShift) shift = maxShift;
      if (shift < -maxShift) shift = -maxShift;

      img.style.setProperty('--silk-shift', shift.toFixed(2) + 'px');
    });

    parallaxTicking = false;
  }

  function requestParallax() {
    if (!parallaxTicking) {
      parallaxTicking = true;
      window.requestAnimationFrame(updateParallax);
    }
  }

  window.addEventListener('scroll', requestParallax, { passive: true });
  window.addEventListener('resize', requestParallax);
  window.addEventListener('load', requestParallax);
  window.addEventListener('orientationchange', requestParallax);
  requestParallax();

  /* ------------------------------------------------------------------------
     Музыка.
     Автовключение при первом скроллинге; если браузер блокирует звук без
     жеста — повторяем попытки при скролле и первом касании/клике/клавише.
     Если файл не загрузился — кнопку скрываем, ошибки в консоль не выводим.
     ------------------------------------------------------------------------ */
  var musicButton = document.getElementById('music-toggle');
  var audio = new Audio();
  var musicFailed = false;
  var userPausedMusic = false;

  audio.loop = true;
  // Подгружаем файл заранее, чтобы при первом скролле звук стартовал сразу.
  audio.preload = 'auto';
  audio.src = 'audio/music.mp3';

  function setMusicUI(isPlaying) {
    if (!musicButton) return;
    musicButton.classList.toggle('is-playing', isPlaying);
    musicButton.setAttribute('aria-pressed', isPlaying ? 'true' : 'false');
    musicButton.setAttribute('aria-label', isPlaying ? 'Выключить звук' : 'Включить звук');
  }

  function hideMusicButton() {
    musicFailed = true;
    if (musicButton) musicButton.hidden = true;
    try {
      audio.pause();
    } catch (e) {
      // Молча игнорируем: отсутствие музыки не должно ломать страницу.
    }
  }

  audio.addEventListener('error', hideMusicButton);

  function tryPlayMusic() {
    if (musicFailed || !audio) return;
    var promise = audio.play();
    if (promise && typeof promise.then === 'function') {
      promise.then(function () {
        setMusicUI(true);
      }).catch(function () {
        // Браузер пока блокирует звук — повторим при следующем скролле/жесте.
        setMusicUI(false);
      });
    } else {
      setMusicUI(!audio.paused);
    }
  }

  // Автовключение при первом скроллинге. Если браузер требует жест пользователя,
  // пробуем снова при каждом скролле и при первом касании/клике/клавише,
  // пока музыка не заиграет. Если гость выключил звук кнопкой — сами не включаем.
  function autoStartMusic(event) {
    if (musicFailed || userPausedMusic || !audio.paused) return;
    // Клик по самой кнопке музыки обрабатывается отдельно.
    if (musicButton && event && event.target && musicButton.contains(event.target)) return;
    tryPlayMusic();
  }

  window.addEventListener('scroll', autoStartMusic, { passive: true });
  window.addEventListener('wheel', autoStartMusic, { passive: true });
  document.addEventListener('touchstart', autoStartMusic, { passive: true });
  document.addEventListener('touchend', autoStartMusic, { passive: true });
  document.addEventListener('pointerdown', autoStartMusic, { passive: true });
  document.addEventListener('click', autoStartMusic);
  document.addEventListener('keydown', autoStartMusic);

  if (musicButton) {
    musicButton.hidden = false;
    setMusicUI(false);

    musicButton.addEventListener('click', function (event) {
      event.stopPropagation();
      if (musicFailed) return;

      if (audio.paused) {
        userPausedMusic = false;
        tryPlayMusic();
      } else {
        try {
          audio.pause();
        } catch (e) {
          // Молча игнорируем.
        }
        userPausedMusic = true;
        setMusicUI(false);
      }
    });
  }

  /* ------------------------------------------------------------------------
     Форма опроса гостей: выбранные пилюли и отправка через Web3Forms.
     Вопрос 02 — несколько напитков (checkbox). Вопрос 03 — аллергия.
     ------------------------------------------------------------------------ */
  var form = document.getElementById('guest-form');
  var submitButton = document.getElementById('submit-button');
  var formStatus = document.getElementById('form-status');
  var formSuccess = document.getElementById('form-success');
  var nameInput = document.getElementById('guest-name');
  var allergyNone = document.querySelector('input[name="allergy-none"]');
  var allergyText = document.getElementById('allergy-text');
  var WEB3FORMS_ACCESS_KEY = 'b8035995-0ddf-452a-9bf4-a107f375c152';
  var isSending = false;

  function updateSelectedPills() {
    if (!form) return;
    var pills = form.querySelectorAll('.option-pill');
    Array.prototype.forEach.call(pills, function (pill) {
      var input = pill.querySelector('input[type="radio"], input[type="checkbox"]');
      pill.classList.toggle('is-selected', !!(input && input.checked));
    });
  }

  function showStatus(message, isError) {
    if (!formStatus) return;
    formStatus.textContent = message;
    formStatus.hidden = false;
    formStatus.classList.toggle('is-error', !!isError);
  }

  function hideStatus() {
    if (!formStatus) return;
    formStatus.hidden = true;
    formStatus.textContent = '';
    formStatus.classList.remove('is-error');
  }

  if (form) {
    updateSelectedPills();

    form.addEventListener('change', function (event) {
      if (event.target && event.target.matches('input[type="radio"], input[type="checkbox"]')) {
        updateSelectedPills();
      }
    });

    if (nameInput) {
      nameInput.addEventListener('input', function () {
        nameInput.setCustomValidity('');
      });
    }

    // Вопрос 03: «Нет» и текст взаимоисключающие.
    // Отметили «Нет» — очищаем поле; начали писать — снимаем «Нет».
    if (allergyNone && allergyText) {
      allergyNone.addEventListener('change', function () {
        if (allergyNone.checked) {
          allergyText.value = '';
        }
      });
      allergyText.addEventListener('input', function () {
        if (allergyText.value.trim() !== '' && allergyNone.checked) {
          allergyNone.checked = false;
          updateSelectedPills();
        }
      });
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (isSending) return;

      hideStatus();

      var fullName = nameInput ? nameInput.value.trim() : '';
      if (!fullName) {
        if (nameInput) {
          nameInput.setCustomValidity('Введите имя и фамилию');
          nameInput.reportValidity();
        }
        return;
      }

      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      var attendance = form.querySelector('input[name="attendance"]:checked');

      // Вопрос 02: несколько напитков; требуем хотя бы один.
      var drinkValues = [];
      Array.prototype.forEach.call(form.querySelectorAll('input[name="drink"]:checked'), function (input) {
        drinkValues.push(input.value);
      });
      if (drinkValues.length === 0) {
        showStatus('Пожалуйста, выберите хотя бы один напиток.', true);
        return;
      }

      // Вопрос 03: «Нет», текст аллергии или «Не указано».
      var allergyAnswer = 'Не указано';
      if (allergyNone && allergyNone.checked) {
        allergyAnswer = 'Нет';
      } else if (allergyText && allergyText.value.trim() !== '') {
        allergyAnswer = allergyText.value.trim();
      }

      var payload = {
        access_key: WEB3FORMS_ACCESS_KEY,
        subject: 'Ответ гостя на свадебное приглашение',
        name: fullName,
        'Имя и фамилия': fullName,
        'Сможете ли вы прийти?': attendance ? attendance.value : '',
        'Какие напитки вы предпочитаете?': drinkValues.join(', '),
        'Нет ли у вас аллергии?': allergyAnswer
      };

      isSending = true;
      if (submitButton) {
        submitButton.disabled = true;
        submitButton.setAttribute('aria-busy', 'true');
      }

      fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(payload)
      })
        .then(function (response) {
          return response.json().catch(function () {
            return {};
          }).then(function (data) {
            if (!response.ok || data.success === false) {
              throw new Error('submit_failed');
            }
            return data;
          });
        })
        .then(function () {
          if (form) form.hidden = true;
          if (formSuccess) formSuccess.hidden = false;
        })
        .catch(function () {
          showStatus('Не удалось отправить ответ, попробуйте ещё раз.', true);
        })
        .finally(function () {
          isSending = false;
          if (submitButton) {
            submitButton.disabled = false;
            submitButton.removeAttribute('aria-busy');
          }
        });
    });
  }
})();
