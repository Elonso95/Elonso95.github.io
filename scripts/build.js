/**
 * Genera la web publicada en _site/: una página por idioma con los textos ya escritos.
 *
 * Uso: node scripts/build.js
 *
 * - src/index.html es la plantilla. Los elementos con la clase "translate" y un data-key
 *   se rellenan con el texto de data/translations.js para cada idioma.
 * - Las recomendaciones del carrusel salen de data/recommendations.json: cada una tiene
 *   "name", "linkedin" y "text", una lista de párrafos ("" deja una línea en blanco).
 * - El idioma por defecto se publica en la raíz y el resto en su carpeta (es/, ...).
 * - Copia los recursos (CSS, JS, imágenes, documentos) y genera sitemap.xml y robots.txt.
 *   Como robots.txt solo se lee en la raíz del dominio, también enlaza los sitemaps de las
 *   otras webs publicadas bajo él (site.otherSitemaps).
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const output = path.join(root, '_site');

const site = {
	url: 'https://elonso95.github.io/',
	defaultLanguage: 'en',
	languages: {
		en: { folder: '', locale: 'en_GB' },
		es: { folder: 'es/', locale: 'es_ES' }
	},
	template: 'src/index.html',
	translations: 'data/translations.js',
	recommendations: 'data/recommendations.json',
	copy: ['dist', 'assets', 'favicon.png', 'google2b1b5986881ddb0d.html'],
	otherSitemaps: ['https://elonso95.github.io/J_Vincent_A_R/sitemap.xml']
};

const translations = require(path.join(root, site.translations));
const recommendations = JSON.parse(fs.readFileSync(path.join(root, site.recommendations), 'utf8'));
const template =fs.readFileSync(path.join(root, site.template), 'utf8');

fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });

for (const language of Object.keys(site.languages)) {
	const page = buildPage(language);
	const folder = path.join(output, site.languages[language].folder);
	fs.mkdirSync(folder, { recursive: true });
	fs.writeFileSync(path.join(folder, 'index.html'), page);
}

for (const item of site.copy) {
	fs.cpSync(path.join(root, item), path.join(output, item), { recursive: true });
}

fs.writeFileSync(path.join(output, 'sitemap.xml'), buildSitemap());
fs.writeFileSync(path.join(output, 'robots.txt'), buildRobots());

console.log('Web generada en ' + path.relative(root, output) + ': ' + Object.keys(site.languages).join(', '));

function buildPage(language) {
	const texts = translations[language];
	const depth = site.languages[language].folder.split('/').filter(Boolean).length;
	let html = fillTranslations(template, texts, language);
	html = fillYearsOfExperience(html);
	html = fillRecommendations(html);
	html = prefixRelativeUrls(html, '../'.repeat(depth));
	html = setLanguageLinks(html, depth);
	html = setHead(html, language, texts);
	return html;
}

function fillTranslations(html, texts, language) {
	const startTag = /<([a-zA-Z][\w-]*)(\s[^>]*)?>/g;
	let result = '';
	let position = 0;
	let match;
	while ((match = startTag.exec(html)) !== null) {
		const attributes = match[2] || '';
		const classes = (attributes.match(/\sclass="([^"]*)"/) || [, ''])[1].split(/\s+/);
		const key = (attributes.match(/\sdata-key="([^"]*)"/) || [])[1];
		if (!classes.includes('translate') || !key) {
			continue;
		}
		const tagName = match[1].toLowerCase();
		const contentStart = match.index + match[0].length;
		const contentEnd = findClosingTag(html, tagName, contentStart);
		result += html.slice(position, contentStart) + getText(texts, key, language);
		position = contentEnd;
		startTag.lastIndex = contentEnd;
	}
	return result + html.slice(position);
}

function findClosingTag(html, tagName, from) {
	const tags = new RegExp('<(/?)' + tagName + '(?=[\\s>/])[^>]*>', 'gi');
	tags.lastIndex = from;
	let depth = 1;
	let match;
	while ((match = tags.exec(html)) !== null) {
		depth += match[1] ? -1 : 1;
		if (depth === 0) {
			return match.index;
		}
	}
	throw new Error('No se encuentra el cierre de <' + tagName + '>');
}

function getText(texts, key, language) {
	const text = key.split('.').reduce((value, part) => (value == null ? value : value[part]), texts);
	if (typeof text !== 'string') {
		throw new Error('Falta la traducción "' + key + '" en el idioma "' + language + '"');
	}
	return text;
}

function fillYearsOfExperience(html) {
	return html.replace(/(<span id="years" data-since="(\d+)">)(<\/span>)/g, (all, start, since, end) =>
		start + (new Date().getFullYear() - Number(since)) + end);
}

function fillRecommendations(html) {
	const nl = html.includes('\r\n') ? '\r\n' : '\n';
	return html.replace(/(\r?\n)(\t*)(<(div|ol)\s[^>]*\bdata-recommendations="(items|indicators)"[^>]*>)(<\/\4>)/g,
		(all, lineBreak, indent, start, tagName, part, end) => {
			const lines = part === 'items' ? recommendationItems() : recommendationIndicators();
			return lineBreak + indent + start + lines.map(line => nl + indent + '\t' + line).join('') + nl + indent + end;
		});
}

function recommendationItems() {
	return recommendations.flatMap((recommendation, index) => [
		'<div class="carousel-item' + (index === 0 ? ' active' : '') + '">',
		'\t<div class="testimonial">',
		'\t\t<div class="testimonial-body">',
		'\t\t\t<h3 class="testimonial-title">' + escapeHtml(recommendation.name) + '</h3>',
		'\t\t\t<h4 class="testimonial-subtitle"><a href="' + escapeAttribute(recommendation.linkedin) + '" target="_blank">Linkedin</a></h4>',
		'\t\t\t<p class="testimonial-text">'
	].concat(
		recommendation.text.map((paragraph, line) =>
			'\t\t\t\t' + escapeHtml(paragraph) + (line < recommendation.text.length - 1 ? '<br />' : '')),
		'\t\t\t</p>',
		'\t\t</div>',
		'\t</div>',
		'</div>'
	));
}

function recommendationIndicators() {
	return recommendations.map((recommendation, index) =>
		'<li data-target="#carousel" data-slide-to="' + index + '"' + (index === 0 ? ' class="active"' : '') + '></li>');
}

function prefixRelativeUrls(html, prefix) {
	if (!prefix) {
		return html;
	}
	return html.replace(/(\s(?:src|href|data-light-src|data-dark-src)=")([^"]*)"/g, (all, attribute, url) =>
		isRelative(url) ? attribute + prefix + url + '"' : all);
}

function isRelative(url) {
	return url !== '' && !/^(#|\/|\.|[a-z][a-z0-9+.-]*:)/i.test(url);
}

function setLanguageLinks(html, depth) {
	const toRoot = depth ? '../'.repeat(depth) : './';
	return html.replace(/(<a\s[^>]*\bhref=")[^"]*("[^>]*\bdata-language="([^"]+)")/g, (all, start, end, language) =>
		start + toRoot + site.languages[language].folder + end);
}

function setHead(html, language, texts) {
	const current = site.languages[language];
	const pageUrl = site.url + current.folder;
	const otherLanguages = Object.keys(site.languages).filter(other => other !== language);
	const description = escapeAttribute(texts.meta.description);
	const nl = html.includes('\r\n') ? '\r\n' : '\n';

	html = html.replace(/<html lang="[^"]*">/, '<html lang="' + language + '">');
	html = html.replace(/(<meta property="og:url" content=")[^"]*"/, '$1' + pageUrl + '"');
	html = html.replace(/(<meta property="og:description" content=")[^"]*"/, '$1' + description + '"');
	html = html.replace(/(<meta name="description" content=")[^"]*"/, '$1' + description + '"');
	html = html.replace(/\r?\n\t<meta property="og:locale:alternate" content="[^"]*"\/>/g, '');
	html = html.replace(/(<meta property="og:locale" content=")[^"]*"(\/>)/, (all, start, end) =>
		start + current.locale + '"' + end +
		otherLanguages.map(other => nl + '\t<meta property="og:locale:alternate" content="' + site.languages[other].locale + '"/>').join(''));

	const links = ['<link rel="canonical" href="' + pageUrl + '">']
		.concat(Object.keys(site.languages).map(other =>
			'<link rel="alternate" hreflang="' + other + '" href="' + site.url + site.languages[other].folder + '">'))
		.concat('<link rel="alternate" hreflang="x-default" href="' + site.url + '">');
	html = html.replace(/\r?\n\t<title>/, title => links.map(link => nl + '\t' + link).join('') + title);

	if (language === site.defaultLanguage) {
		html = html.replace('<meta charset="UTF-8">', match => match + languageRedirect(nl));
	}
	return html;
}

function languageRedirect(nl) {
	const folders = {};
	Object.keys(site.languages)
		.filter(language => language !== site.defaultLanguage)
		.forEach(language => { folders[language] = site.languages[language].folder; });
	return [
		'',
		'\t<script>',
		'\t\t(function () {',
		'\t\t\tvar folders = ' + JSON.stringify(folders) + ';',
		'\t\t\tvar language;',
		'\t\t\ttry {',
		'\t\t\t\tlanguage = localStorage.getItem(\'language\');',
		'\t\t\t} catch (e) {}',
		'\t\t\tif (!language) {',
		'\t\t\t\tlanguage = (navigator.language || \'\').toLowerCase().split(\'-\')[0];',
		'\t\t\t}',
		'\t\t\tif (folders[language]) {',
		'\t\t\t\tlocation.replace(folders[language] + location.hash);',
		'\t\t\t}',
		'\t\t})();',
		'\t</script>'
	].join(nl);
}

function buildSitemap() {
	const alternates = Object.keys(site.languages).map(language =>
		'\t\t<xhtml:link rel="alternate" hreflang="' + language + '" href="' + site.url + site.languages[language].folder + '"/>').join('\n');
	const urls = Object.keys(site.languages).map(language =>
		'\t<url>\n\t\t<loc>' + site.url + site.languages[language].folder + '</loc>\n' + alternates + '\n\t</url>').join('\n');
	return '<?xml version="1.0" encoding="UTF-8"?>\n' +
		'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' +
		urls + '\n</urlset>\n';
}

function buildRobots() {
	const sitemaps = [site.url + 'sitemap.xml'].concat(site.otherSitemaps);
	return 'User-agent: *\nAllow: /\n\n' + sitemaps.map(sitemap => 'Sitemap: ' + sitemap + '\n').join('');
}

function escapeHtml(text) {
	return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function escapeAttribute(text) {
	return text.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
}
