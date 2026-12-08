// Lógica de la página: temas, idioma, años de experiencia y animación de entrada de las secciones.
// Se carga al final del <body>, después de all.js (jQuery + Bootstrap) e i18n.js.

$(function () {
	$('[data-toggle="tooltip"]').tooltip();
	revealSectionsWhileScrolling();

	$('.preview-theme').click(function () {
		applyTheme($(this).data('theme'), $(this).data('mode'));
		return false;
	});

	applyThemeImages();
	updateDownloadButton();
});

function revealSectionsWhileScrolling() {
	if (!('IntersectionObserver' in window)) {
		return;
	}
	var observer = new IntersectionObserver(function (entries) {
		entries.forEach(function (entry) {
			if (entry.isIntersecting) {
				entry.target.classList.add('interaction-in');
				observer.unobserve(entry.target);
			}
		});
	}, { rootMargin: '0px 0px -10% 0px' });
	document.querySelectorAll('.section').forEach(function (section) {
		observer.observe(section);
	});
}

function isDarkMode() {
	return document.documentElement.getAttribute('data-mode') === 'dark';
}

function applyTheme(theme, mode) {
	var root = document.documentElement;
	root.setAttribute('data-theme', theme);
	if (mode === 'dark') {
		root.setAttribute('data-mode', 'dark');
	} else {
		root.removeAttribute('data-mode');
	}
	try {
		localStorage.setItem('theme', theme);
		localStorage.setItem('theme-mode', mode);
	} catch (e) {}
	applyThemeImages();
	updateDownloadButton();
}

function applyThemeImages() {
	var imgSrcData = isDarkMode() ? 'light-src' : 'dark-src';
	$('img[data-' + imgSrcData + ']').each(function () {
		$(this).attr('src', $(this).data(imgSrcData));
	});
}

function updateDownloadButton() {
	document.getElementById('download-cv').className = isDarkMode() ? 'button-cv-dark' : 'button-cv';
}

function updateYearsOfExperience() {
	var startYear = 2018;
	document.getElementById('years').innerHTML = new Date().getFullYear() - startYear;
}

function callToChangeLanguage(language) {
	changeLanguage(language);
	updateDownloadButton();
	updateYearsOfExperience();
}

document.addEventListener('DOMContentLoaded', function () {
	var userLanguage = navigator.language || navigator.userLanguage;
	callToChangeLanguage(userLanguage.includes('es') ? 'es' : 'en');
});
