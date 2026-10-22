// Replace the bracketed samples with your details. Keep IDs stable: the scene
// stations and project articles use the same values. Replace # with real URLs.
export const profile = {
  name: 'Your name [replace me]',
  introduction: '[Replace with a short introduction to your work across software systems, game development, and graphics.]',
  roles: ['Backend & full stack', 'Game development', 'Graphics & shaders'],
  about: '[Write a short personal introduction. Tell visitors what you enjoy building, what interests you, and what you would like to work on next.]',
  links: [
    { label: 'Email', href: '#' },
    { label: 'GitHub', href: '#' },
    { label: 'LinkedIn', href: '#' },
  ],
};

export const projects = [
  {
    id: 'systems-project',
    title: '[Your systems project]',
    discipline: 'Backend & full stack',
    summary: '[Describe the problem your application or service solves, and who uses it.]',
    contribution: '[Explain the part you designed and built.]',
    tools: ['[Add languages, frameworks, and infrastructure.]'],
    scenePosition: [-2.4, 0.5, 0.6],
    href: '#',
  },
  {
    id: 'game-project',
    title: '[Your game project]',
    discipline: 'Game development',
    summary: '[Introduce the game, its central mechanic, and the experience you wanted to create.]',
    contribution: '[Describe your gameplay, engine, or tools work.]',
    tools: ['[Add the engine, languages, and development tools.]'],
    scenePosition: [2.2, 0.7, -0.5],
    href: '#',
  },
  {
    id: 'graphics-project',
    title: '[Your graphics project]',
    discipline: 'Graphics & shaders',
    summary: '[Introduce the visual technique, rendering experiment, or procedural system explored here.]',
    contribution: '[Explain the effect or rendering approach you implemented.]',
    tools: ['[Add graphics APIs, shader languages, and tools.]'],
    scenePosition: [0.7, -1.6, 1.2],
    href: '#',
  },
];

export const capabilities = [
  { id: 'systems', title: 'Backend & full stack', summary: '[Add your experience with services, data, APIs, and interfaces.]' },
  { id: 'games', title: 'Game development', summary: '[Add your experience with gameplay, engines, and development tools.]' },
  { id: 'graphics', title: 'Graphics programming', summary: '[Add your experience with shaders, rendering, and procedural geometry.]' },
];
