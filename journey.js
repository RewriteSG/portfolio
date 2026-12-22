import { followScroll, crossing } from './scroll.js?v=pixels';
import { clamp, motion, still, landingProgress, settings } from './config.js';
import { homePose } from './hero.js?v=pixels';
import { flightCamera } from './camera.js?v=dive';

export function shooterJourney(showcase, contact) {
  const home = document.querySelector('#home');
  const gallery = document.querySelector('#gallery');
  const feature = gallery.querySelector('.feature');
  const about = document.querySelector('#about');
  const stage = document.querySelector('.portrait');
  const links = document.querySelector('#links');
  const contactSection = document.querySelector('#contact');
  const dialog = document.querySelector('dialog');
  const header = document.querySelector('header');
  const camera = flightCamera();

  let pending, previous;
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
      stage.classList.remove('away');
      showcase.leave(false);
      contact.leave(false);
      return;
    }
    const bar = header.offsetHeight;
    const height = innerHeight - bar;
    const game = (showcase.size ? gallery.closest('section') : gallery).getBoundingClientRect();
    const demo = stage.getBoundingClientRect();
    const link = links.getBoundingClientRect();
    const section = about.getBoundingClientRect();
    const unit = showcase.size || Math.min(settings.encounters.hero.size, game.width / 16, game.width < 800 ? 19 : 26);
    const platformX = Math.max(unit, Math.min(game.width - unit, game.width * showcase.x));
    const platform = {
      x: game.left + platformX, y: game.top + showcase.y - unit / 2,
      face: showcase.face, size: unit, surface: feature, origin: platformX + 'px 0',
      directory: !!showcase.size
    };
    const middle = {
      x: demo.left + demo.width * .08, y: demo.bottom - demo.width * .14,
      size: demo.width * .075, aim: -.55, face: 1,
      surface: stage, origin: '8% 86%'
    };
    const contactX = Math.max(contact.size, contact.x * link.width);
    const end = {
      x: link.left + contactX, y: link.top + contact.y - contact.size / 2,
      size: contact.size, face: contact.face, surface: links.querySelector('a'), origin: contactX + 'px 0'
    };
    const departure = bar + Math.min(144, height * .22);
    // Short screens need enough room to read and operate the last control before takeoff.
    const leaveGallery = showcase.size ? bar - 1 : Math.min(departure, innerHeight - game.height - 64);
    const leaveProfile = Math.min(departure, innerHeight - (section.bottom - middle.y) - 24);
    const arrival = bar + Math.max(height * .72, middle.y - section.top + 2);
    const remaining = document.documentElement.scrollHeight - innerHeight - scrollY;
    // In landscape the contact heading can reach its anchor before the link is centered.
    const untilContact = Math.min(remaining - 2, contactSection.getBoundingClientRect().top - bar - 2,
      link.top - bar - height * .64);
    const dive = landingProgress();
    const shotDistance = Math.max(1, untilContact + leaveProfile - middle.y);
    const toExit = showcase.exit ?? (game.top - leaveGallery);
    const leap = clamp(-toExit / Math.max(1, middle.y - arrival - toExit));
    const shot = clamp((leaveProfile - middle.y) / shotDistance);
    const progress = dive + leap + shot;
    const express = crossing && clamp((scrollY - crossing.start) / crossing.distance);
    const flying = express > 0 && express < 1;
    showcase.leave(flying || dive < 1 || leap > 0);
    stage.classList.toggle('away', flying || leap < 1 || shot > 0);
    contact.leave(flying || shot < 1);

    if (flying) {
      const stops = { home: homePose(), showcase: platform, projects: platform, about: middle, contact: end };
      const origin = Object.values(stops).reduce((a, b) => {
        const center = innerHeight / 2 - (scrollY - crossing.start);
        return Math.abs(a.y - center) < Math.abs(b.y - center) ? a : b;
      });
      camera.paint(crossing.distance < 0 ? 'rise' : 'cross', origin, stops[crossing.target],
        express, bar, crossing.distance);
    } else if (dive < 1) {
      camera.paint('dive', homePose(), platform, dive, bar, scrollY / dive);
    } else if (leap < 1 && (leap > 0 || !showcase.active)) {
      camera.paint('leap', platform, middle, leap, bar, Math.max(1,middle.y - arrival - toExit));
    } else if (shot > 0 && (shot < 1 || !contact.active)) {
      camera.paint('shot', middle, end, shot, bar, shotDistance);
    } else {
      camera.hide();
    }
    if (!flying && previous !== undefined && previous < progress) {
      if (progress === 1 && previous > 0) land(showcase.size ? gallery.closest("section") : gallery, platformX, showcase.size ? showcase.y : 0);
      if (progress === 2 && previous > 1) land(stage, middle.x - demo.left, middle.y - demo.top + middle.size / 2);
      if (progress === 3 && previous > 2) land(links, contactX, 0);
    }
    previous = progress;
  }
  function schedule() {
    pending ||= requestAnimationFrame(update);
  }
  followScroll(update);
  for (const event of ['resize', 'winghandoff']) window.addEventListener(event, schedule, { passive: true });
  motion.addEventListener('change', schedule);
  document.addEventListener('visibilitychange', schedule);
  document.addEventListener('focusin', schedule);
  document.addEventListener('focusout', schedule);
  new MutationObserver(schedule).observe(dialog, { attributes: true, attributeFilter: ['open'] });
  const geometry = new ResizeObserver(schedule);
  for (const el of [gallery, about, stage, links]) geometry.observe(el);
  update();
}
