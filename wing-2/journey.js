import { followScroll, crossing } from './scroll.js?v=tracking';
import { clamp, motion, still, landingProgress, settings } from './config.js';
import { homePose } from './hero.js?v=tracking';
import { flightCamera } from './camera.js';

export function shooterJourney(showcase, range, contact) {
  const home = document.querySelector('#home');
  const gallery = document.querySelector('#gallery');
  const feature = gallery.querySelector('.feature');
  const about = document.querySelector('#about');
  const stage = document.querySelector('#object');
  const links = document.querySelector('#links');
  const dialog = document.querySelector('dialog');
  const header = document.querySelector('header');
  const camera = flightCamera();

  let pending, previous;
  let usingRangeAt;
  const controls = stage.closest('.range');
  function dockForInput() {
    usingRangeAt = scrollY;
    schedule();
  }
  controls.addEventListener('focusin', dockForInput);
  controls.addEventListener('click', dockForInput);
  controls.addEventListener('input', dockForInput);

  function land(platform, x, y) {
    const glint = document.createElement('i');
    glint.className = 'touchdown';
    glint.style.left = x + 'px';
    glint.style.top = y + 'px';
    platform.append(glint);
    for (const distance of [-36, -18, 18, 36]) {
      const chip = document.createElement('i');
      glint.append(chip);
      chip.animate([
        { transform: 'translate(0,0)' },
        { transform: 'translate(' + distance * .6 + 'px,-' + (28 - Math.abs(distance) * .34) + 'px)', offset: .45 },
        { transform: 'translate(' + distance + 'px,0)', opacity: 0 }
      ], { duration: 275, easing: 'ease-out' });
    }
    glint.animate([
      { transform: 'scaleX(.15)', opacity: 1 },
      { transform: 'scaleX(1)', opacity: 0 }
    ], { duration: 280, easing: 'ease-out' }).onfinish = () => glint.remove();
  }

  function update() {
    cancelAnimationFrame(pending);
    pending = 0;
    const enabled = !still();
    home.classList.toggle('camera-route', enabled);
    home.classList.toggle('following', enabled && scrollY > 0);
    const reading = document.activeElement?.matches('main :is(button,a,input):focus-visible') &&
      document.activeElement.getBoundingClientRect().bottom > header.offsetHeight &&
      document.activeElement.getBoundingClientRect().top < innerHeight;
    if (!enabled || (reading && !crossing) || document.hidden || dialog.open || scrollY <= 0) {
      previous = undefined;
      camera.hide();
      range.leave(false);
      showcase.leave(false);
      contact.leave(false);
      return;
    }
    const bar = header.offsetHeight;
    const height = innerHeight - bar;
    const game = gallery.getBoundingClientRect();
    const demo = stage.getBoundingClientRect();
    const link = links.getBoundingClientRect();
    const section = about.getBoundingClientRect();
    const unit = Math.min(settings.encounters.hero.size, game.width / 16, game.width < 800 ? 19 : 26);
    const platformX = Math.max(unit, Math.min(game.width - unit, game.width * showcase.x));
    const platform = {
      x: game.left + platformX, y: game.top + showcase.y - unit / 2,
      face: showcase.face, size: unit, surface: feature, origin: platformX + 'px 0'
    };
    const middle = {
      x: demo.left + range.x * demo.width, y: demo.top + range.y * demo.height,
      size: range.size * demo.width, aim: range.aim, face: 1,
      surface: stage.firstElementChild, origin: '12% 83.2%'
    };
    const contactX = Math.max(contact.size, contact.x * link.width);
    const end = {
      x: link.left + contactX, y: link.top + contact.y - contact.size / 2,
      size: contact.size, face: contact.face, surface: links.querySelector('a'), origin: contactX + 'px 0'
    };
    const departure = bar + Math.min(144, height * .22);
    // Short screens need enough room to read and operate the last control before takeoff.
    const leaveGallery = Math.min(departure, innerHeight - game.height - 64);
    const leaveRange = Math.min(departure, innerHeight - (controls.getBoundingClientRect().bottom - middle.y) - 44);
    const arrival = bar + Math.max(height * .72, middle.y - section.top + 2);
    const remaining = document.documentElement.scrollHeight - innerHeight - scrollY;
    const untilContact = Math.min(remaining - 2, link.top - bar - height * .64);
    if (usingRangeAt !== undefined && Math.abs(scrollY - usingRangeAt) > 24) usingRangeAt = undefined;
    const dive = landingProgress();
    const leapDistance = Math.max(1, middle.y - game.top - arrival + leaveGallery);
    const shotDistance = Math.max(1, untilContact + leaveRange - middle.y);
    const leap = usingRangeAt !== undefined ? 1 : clamp((leaveGallery - game.top) / leapDistance);
    const shot = usingRangeAt !== undefined ? 0 : clamp((leaveRange - middle.y) / shotDistance);
    const progress = dive + leap + shot;
    const express = crossing && clamp((scrollY - crossing.start) / crossing.distance);
    const flying = express > 0 && express < 1;
    showcase.leave(flying || dive < 1 || leap > 0);
    range.leave(flying || leap < 1 || shot > 0);
    contact.leave(flying || shot < 1);

    if (flying) {
      const stops = { home: homePose(), showcase: platform, about: middle, contact: end };
      const origin = Object.values(stops).reduce((a, b) => {
        const center = innerHeight / 2 - (scrollY - crossing.start);
        return Math.abs(a.y - center) < Math.abs(b.y - center) ? a : b;
      });
      camera.paint(crossing.distance < 0 ? 'rise' : 'cross', origin, stops[crossing.target],
        express, bar, crossing.distance);
    } else if (dive < 1) {
      camera.paint('dive', homePose(), platform, dive, bar, scrollY / dive);
    } else if (leap < 1 && (leap > 0 || !showcase.active)) {
      camera.paint('leap', platform, middle, leap, bar, leapDistance);
    } else if (shot > 0 && (shot < 1 || !contact.active)) {
      camera.paint('shot', middle, end, shot, bar, shotDistance);
    } else {
      camera.hide();
    }
    if (!flying && previous !== undefined && previous < progress) {
      if (progress === 1 && previous > 0) land(gallery, platformX, 0);
      if (progress === 2 && previous > 1) land(stage, middle.x - demo.left, middle.y - demo.top + middle.size / 2);
      if (progress === 3 && previous > 2) land(links, contactX, 0);
    }
    previous = progress;
  }
  function schedule() {
    pending ||= requestAnimationFrame(update);
  }
  followScroll(update);
  for (const event of ['resize', 'winghandoff', 'visualchange']) window.addEventListener(event, schedule, { passive: true });
  motion.addEventListener('change', schedule);
  document.addEventListener('visibilitychange', schedule);
  document.addEventListener('focusin', schedule);
  document.addEventListener('focusout', schedule);
  new MutationObserver(schedule).observe(dialog, { attributes: true, attributeFilter: ['open'] });
  const geometry = new ResizeObserver(schedule);
  for (const el of [gallery, about, stage, links]) geometry.observe(el);
  update();
}
