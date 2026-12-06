import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultContent, directionsLink, locationLinks, parseContent, socialLinks } from '../lib/content.ts';
import { applyContactOverrides, readContactOverrides } from '../lib/contact-env.ts';

test('a fresh site has sample services and waits for real contact details', () => {
  assert.equal(defaultContent.services.length, 3);
  assert.equal(directionsLink(defaultContent.address), null);
  assert.deepEqual(socialLinks(defaultContent), []);
});

test('contact links preserve the address and accented WhatsApp message', () => {
  const content = parseContent({
    ...defaultContent,
    address: '  Avenida Colón #9, La Habana  ',
    instagram: 'https://www.instagram.com/barberia.ejemplo/',
    whatsapp: '+53 5555 0100',
    whatsappMessage: '¡Hola! ¿Tienen cita para un corte & barba?',
  });
  assert.equal(new URL(directionsLink(content.address)!).searchParams.get('destination'), 'Avenida Colón #9, La Habana');
  assert.deepEqual(socialLinks(content).map((link) => link.name), ['Instagram', 'WhatsApp']);
  const whatsapp = new URL(socialLinks(content)[1].href);
  assert.equal(whatsapp.pathname, '/5355550100');
  assert.equal(whatsapp.searchParams.get('text'), content.whatsappMessage);
});

test('server validation rejects misleading URLs, malformed numbers and empty services', () => {
  for (const instagram of ['javascript:alert(1)', 'https://instagram.com.example.net/profile', 'https://fake@instagram.com/profile']) {
    assert.throws(() => parseContent({ ...defaultContent, instagram }), /Instagram/);
  }
  assert.throws(() => parseContent({ ...defaultContent, whatsapp: '555-ABC' }), /WhatsApp/);
  assert.throws(() => parseContent({ ...defaultContent, services: [] }), /servicio/);
  assert.throws(() => parseContent({ ...defaultContent, services: [{ name: ' ', description: 'Ejemplo' }] }), /servicio/);
});

test('environment contact settings take precedence without changing the saved content', () => {
  const saved = { ...defaultContent, address: 'Dirección guardada', whatsapp: '5355550100' };
  const overrides = readContactOverrides({ BARBERIA_ADDRESS: ' Avenida Colón #9, La Habana ', BARBERIA_WHATSAPP: '+53 5498-4416' });
  const published = applyContactOverrides(saved, overrides);
  assert.equal(new URL(directionsLink(published.address)!).searchParams.get('destination'), 'Avenida Colón #9, La Habana');
  const whatsapp = new URL(socialLinks(published)[0].href);
  assert.equal(whatsapp.pathname, '/5354984416');
  assert.equal(whatsapp.searchParams.get('text'), saved.whatsappMessage);
  assert.equal(saved.address, 'Dirección guardada');
  assert.equal(saved.whatsapp, '5355550100');
});

test('blank or malformed environment contact settings retain the saved values', () => {
  const saved = { ...defaultContent, address: 'Dirección guardada', whatsapp: '5355550100' };
  const overrides = readContactOverrides({ BARBERIA_ADDRESS: '  ', BARBERIA_WHATSAPP: 'abc' });
  assert.deepEqual(applyContactOverrides(saved, overrides), saved);
});

test('a location pin keeps its precision and takes precedence over the address in map links', () => {
  const { coordinates } = readContactOverrides({ BARBERIA_COORDINATES: ' 23.1324962, -82.3982592 ' });
  const maps = locationLinks('Dirección para mostrar', coordinates);
  assert.equal(coordinates, '23.1324962,-82.3982592');
  assert.equal(new URL(maps.directions!).searchParams.get('destination'), coordinates);
  assert.equal(new URL(maps.pin!).searchParams.get('query'), coordinates);
  const embed = new URL(maps.embed!);
  assert.equal(embed.origin, 'https://www.google.com');
  assert.equal(embed.searchParams.get('q'), coordinates);
  assert.equal(embed.searchParams.get('output'), 'embed');
});

test('an invalid or absent pin falls back to address-based directions', () => {
  for (const value of ['90.1,-82', '23,-181', 'https://maps.example', '23, -82, 2', '']) {
    const { coordinates } = readContactOverrides({ BARBERIA_COORDINATES: value });
    assert.equal(coordinates, undefined);
    const maps = locationLinks('Calle 42', coordinates);
    assert.equal(maps.directions, directionsLink('Calle 42'));
    assert.equal(maps.pin, null);
    assert.equal(new URL(maps.embed!).searchParams.get('q'), 'Calle 42');
  }
  assert.deepEqual(locationLinks(''), { directions: null, pin: null, embed: null });
});

