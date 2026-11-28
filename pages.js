'use strict';

// Element toggle helper (from vcard-personal-portfolio)
const elementToggleFunc = function (elem) {
  elem.classList.toggle('active');
};

// Sidebar toggle for mobile & tablet
const sidebar = document.querySelector('[data-sidebar]');
const sidebarBtn = document.querySelector('[data-sidebar-btn]');

if (sidebar && sidebarBtn) {
  sidebarBtn.addEventListener('click', function () {
    elementToggleFunc(sidebar);
    const expanded = sidebar.classList.contains('active');
    sidebarBtn.setAttribute('aria-expanded', String(expanded));
  });
}

// Contact form live validation & submit draft handler
const form = document.querySelector('[data-form]');
const formInputs = document.querySelectorAll('[data-form-input]');
const formBtn = document.querySelector('[data-form-btn]');
const formNote = document.getElementById('formNote');

if (form && formBtn && formInputs.length) {
  const syncValidity = function () {
    if (form.checkValidity()) {
      formBtn.removeAttribute('disabled');
    } else {
      formBtn.setAttribute('disabled', '');
    }
  };

  for (let i = 0; i < formInputs.length; i++) {
    formInputs[i].addEventListener('input', syncValidity);
    formInputs[i].addEventListener('change', syncValidity);
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!form.checkValidity()) return;
    const service = form.elements.service ? form.elements.service.value : 'Enquiry';
    const fullname = form.elements.fullname.value.trim();
    const email = form.elements.email.value.trim();
    const message = form.elements.message.value.trim();
    const subject = encodeURIComponent('Code Master SK Enquiry — ' + service);
    const body = encodeURIComponent(
      `Hi Subham,\n\n${message}\n\nName: ${fullname}\nEmail: ${email}\nTopic: ${service}`
    );
    if (formNote) {
      formNote.textContent = 'Opening your email app with a pre-filled draft — press Send to deliver.';
    }
    window.location.href = `mailto:subhammallick454@gmail.com?subject=${subject}&body=${body}`;
  });
}
