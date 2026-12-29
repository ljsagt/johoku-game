// Small inventory drawings, with no IDs or shared SVG resources between buttons.
(() => {
  'use strict';
  const ink = '#102338', paper = '#fff9e5', gold = '#ffc456', light = '#fff3b0';
  const red = '#e65041', sky = '#8fe1ef', teal = '#217676';
  const icons = Object.create(null);
  function add(id, ...parts) {
    icons[id] = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" ' +
      'width="40" height="40" aria-hidden="true" focusable="false" ' +
      `stroke="${ink}" stroke-width="0" stroke-linecap="round" stroke-linejoin="round">` +
      parts.join('') + '</svg>';
  }
  const shape = (fill, d, w = 0) => `<path d="${d}" fill="${fill}" stroke-width="${w}"/>`;
  const line = (stroke, d, w = 1.6) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}"/>`;
  const dot = (x, y, r, fill, w = 0) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke-width="${w}"/>`;
  const rect = (x, y, a, b, r, fill, w = 0) =>
    `<rect x="${x}" y="${y}" width="${a}" height="${b}" rx="${r}" fill="${fill}" stroke-width="${w}"/>`;
  const group = (transform, ...parts) => `<g transform="${transform}">${parts.join('')}</g>`;
  const star = (x, y, size = 1) => group(`translate(${x} ${y}) scale(${size})`,
    shape(gold, 'M0-6 1.7-1.5 6 0 1.7 1.5 0 6-1.7 1.5-6 0-1.7-1.5Z', 1.5),
    dot(0, 0, 1.5, paper));

  add('bag',
    shape('#965340', 'M11 13V8Q11 4 15 4H25Q29 4 29 8V13H25V9Q25 8 24 8H16Q15 8 15 9V13Z', 2),
    line('#f4b279', 'M13 8Q13 6 16 6H23'),
    rect(3, 11, 34, 24, 4, '#904633', 2.3),
    shape('#582c31', 'M4 29H31Q34 29 34 26V15H36V31L34 34H6Z'),
    shape('#d77b45', 'M3 14Q3 11 7 11H33Q37 11 37 14V20L33 23H7L3 20Z', 2),
    line('#ffcb85', 'M6 16V14H31M7 21H25'),
    shape('#80402e', 'M9 12H13V27L11 30 9 27ZM27 12H31V27L29 30 27 27Z', 1.2),
    rect(8, 21, 6, 5, 1, gold, 1.4), rect(26, 21, 6, 5, 1, gold, 1.4),
    rect(17, 17, 6, 3, 1, light, 1.2), line(light, 'M10 23H12M28 23H30'));

  add('map',
    shape(paper, 'M3 10 14 5 25 9 37 4V30L25 35 14 31 3 36Z', 2.3),
    shape('#dedab3', 'M14 6 25 10V34L14 30Z'),
    shape('#88c886', 'M5 11 13 8V15L5 19ZM16 23 23 25V32L16 29ZM26 11 35 7V14L26 17Z'),
    line('#51b6cf', 'M5 27 11 23 16 17 24 21 29 27 35 24', 4),
    line('#8d815f', 'M14 7V30M25 10V33', 1),
    line('#d17943', 'M8 31 10 28M13 26 16 24M19 21 22 19', 2.2),
    shape(red, 'M28 24Q20 16 20 11A8 8 0 1 1 36 11Q36 16 28 24Z', 2),
    dot(28, 11, 3.5, paper, 1.2), line('#ffab7f', 'M22.5 10Q23 7 26 6', 1.3));

  add('uniform',
    shape('#345072', 'M13 8 6 11 2 29 8 32 11 23 10 36H30L29 23 32 32 38 29 34 11 27 8Z', 2.1),
    shape('#20344e', 'M22 10 29 11 28 20 30 35H22ZM7 14 9 20 6 28 3 28ZM34 15 37 28 34 29 31 20Z'),
    line('#94aec4', 'M4 25 7 12 13 10M11 34 12 22M27 10 33 12 35 20M29 34H24'),
    shape('#213753', 'M13 4Q20 2 27 4V9L20 13 13 9Z', 2),
    line('#d8e7dc', 'M15 5H25'), line(ink, 'M20 7V35M11 17V23M29 17V23M4 26 8 28M32 28 36 26'),
    line('#93b6c3', 'M23.5 17H27M23 27H27M13 27H17', 1.2),
    ...[10, 15.5, 21, 26.5, 32].map(y => dot(20, y, 1.9, gold, 1.1)),
    line(light, 'M15 7.7 16 8M24 8 25 7.7', 1.4));

  add('crestShirt',
    shape('#fffcf3', 'M13 6 6 9 2 19 9 22 11 18 10 34Q20 38 30 34L29 18 31 22 38 19 34 9 27 6Z', 2.1),
    shape('#c2d7e1', 'M8 12 10 17 8 21 5 19ZM29 9 33 11 36 18 32 20 28 15 29 33Q23 36 11 33L26 31Z'),
    shape('#91acc3', 'M13 5Q20 2 27 5L20 12Z', 1.8),
    line('#7194b1', 'M20 11V35M11 16V23M29 15V23', 1.4),
    shape(paper, 'M13 5 20 12 15 15 11 8ZM27 5 20 12 25 15 29 8Z', 1.6),
    ...[17, 23, 29].map(y => dot(20, y, 1, ink)),
    dot(25.1, 19.7, 3.6, '#213d68'),
    line(paper, 'M24 18V21L23 21.6M26 18V21.5H27M26 19.4 27.2 19M23 19.4H24', .87));

  add('schoolKnit',
    shape('#38577e', 'M13 5 6 9 2 30 8 33 11 23 10 36H30L29 23 32 33 38 30 34 9 27 5Z', 2.2),
    shape('#243854', 'M9 13 10 20 7 31 4 29ZM25 13 32 10 29 17 29 34H23ZM31 18 36 28 33 31Z'),
    shape('#abc5d4', 'M12 5Q20 2 28 5L20 19Z', 1.9),
    shape(paper, 'M14 6 20 9 26 6 20 17Z'),
    line('#9dcae7', 'M5 24 8 10 12 8 20 22 28 8 33 11 35 24M11 30H29M4 27 9 29M31 29 36 27', 1.8),
    line('#182943', 'M11 15V23M29 15V23M14 32V35M18 32V35M22 32V35M26 32V35', 1.3),
    line('#6893b9', 'M11 35H28', 1.3));

  add('judoGi',
    shape('#fffef5', 'M14 5 5 10 2 25 9 27 12 18 9 35H31L28 18 31 27 38 25 35 10 26 5Z', 2.2),
    shape('#bdd0d6', 'M5 23 11 14 9 25ZM29 14 36 23 32 25ZM12 27H29L30 34H27L24 29 11 32Z'),
    shape('#96a5b5', 'M14 5Q20 2 26 5L20 16Z', 1.5),
    shape(paper, 'M14 4 23 17 20 21 10 7Z', 1.6),
    shape('#fffef5', 'M26 4 13 23H19L30 7Z', 1.6),
    line('#83a3b4', 'M4 21 9 23M31 23 36 21M13 29 12 33M26 29 28 33'),
    rect(10, 22, 20, 4, 1, '#243246', 1.8),
    shape('#273753', 'M18 24 12 32 16 34 20 27 24 33 28 31 22 24Z', 1.6),
    rect(17, 21.6, 6, 5.5, 1, '#446285', 1.8), line(gold, 'M24 31 26 30', 1.4));

  add('kendoGi',
    shape('#45638a', 'M14 4 5 8 2 19 10 22 12 16V23H28V16L30 22 38 19 35 8 26 4Z', 2.2),
    shape('#233452', 'M10 8 14 4Q20 2 26 4L30 8 19 21 14 20 18 15Z', 1.4),
    line('#bfd6df', 'M13 6 20 13 27 6M20 13 15 19M11 7 7 10 5 17M30 8 33 10 35 17'),
    shape('#364b72', 'M12 21H28L34 35 23 37 20 32 17 37 6 35Z', 2.1),
    shape('#1f304f', 'M15 22 13 35 10 34ZM20 22 17 35 15 35ZM21 22 28 35 24 35ZM26 22 32 34 29 35Z'),
    line('#91b5d6', 'M13 24 9 33 16 35M17 24 15 33M23 24 25 33M27 24 31 33 24 35', 1.5),
    rect(10.5, 18, 19, 4, .9, '#1a2f4a', 1.7),
    line('#e2d6b2', 'M15 19 25 21M25 19 15 21', 1.3));

  add('shorinji',
    line(gold, 'M3 8H16M7 13H13M2 28H9', 2.8),
    shape('#fffdf0', 'M3 21 11 17 20 29 10 37 4 32Z', 2.2),
    line('#719ab7', 'M6 22 13 33M4 29H8', 1.8),
    shape('#d57446', 'M10 19 16 10 29 5 36 13Q39 17 35 22L26 28 19 31Z', 2.1),
    shape('#ffc67a', 'M10 19 14 11Q15 9 19 10Q20 6 24 7Q26 2 30 5L36 13Q38 18 34 19Q31 23 28 21Q26 25 21 23L16 27Z', 2),
    line('#864338', 'M19 10 26 19M24 7 32 17', 1.7),
    shape('#f0a05e', 'M10 20 13 12Q14 9 17 11L22 16Q24 20 20 21L17 19 16 23', 1.7),
    line('#ffe8a3', 'M15 14 14 17M22 10 24 13M28 7 31 11', 1.9),
    line(red, 'M28 30 34 34M25 33 26 37M31 26 37 27', 2.2));

  add('walk',
    line('#5ba5b0', 'M5 9H13M3 13H9M3 17H6', 2.3),
    shape('#ebebdc', 'M5 19 9 16 14 18 20 9 24 11Q26 19 34 21L37 25V30L33 33H5L3 30Z', 2.2),
    shape('#bfcfd0', 'M6 19 12 22 13 27 5 26ZM23 18 28 22 35 23 36 26 28 27Z'),
    shape(red, 'M6 18 9 16 14 18 20 9 23 11 15 22 10 20 8 24 5 23Z', 1.3),
    shape('#3080a8', 'M12 23 18 17 25 22 27 26 22 26 19 22 15 26Z'),
    line(ink, 'M20 14 24 12M22 17 25 15M25 20 28 18', 1.6),
    shape(paper, 'M4 25Q24 29 37 25V30L33 33H5L3 30Z', 1.8),
    line('#7695a4', 'M7 30H19M22 30H31', 1.3));

  add('arcade',
    shape('#b73c4a', 'M9 3H29L35 7V35L29 37H7V24L12 20 9 12Z', 2.2),
    shape('#ff7451', 'M9 4H29L31 11 28 12 28 20 32 24 29 36H7V24L12 20 9 12Z', 1.8),
    shape('#ffc04a', 'M9 4H29L31 11H9Z', 1.8),
    line(paper, 'M12 6H22M33 16V24', 1.4),
    shape(ink, 'M10 11H29V21H12Z'), shape('#269493', 'M13 12H27V19H15Z'),
    shape('#b4ffda', 'M14 12H20L15 17ZM23 13H25V15H23Z'),
    shape('#e2e5d4', 'M12 20H28L32 25H7Z', 1.6),
    line(ink, 'M15 22V19', 2.2), dot(15, 19, 2.4, red, 1.3),
    dot(23, 22.5, 1.4, ink), dot(27, 22.5, 1.4, red),
    rect(12, 27, 12, 8, 1, '#493448', 1.2), rect(15, 29, 3, 4, .4, gold),
    line(gold, 'M19 6 21 8M23 6 25 8'), line(paper, 'M10 27V32'));

  add('train',
    line(ink, 'M13 28 5 37M27 28 35 37M10 35H30', 3),
    rect(12, 3, 16, 5, 2, '#9db4bb', 2),
    rect(5, 6, 30, 26, 5, paper, 2.2),
    shape('#c3d4d9', 'M31 7 34 10V28L31 31H9L6 28H30Z'),
    rect(7.5, 11, 25, 10, 1.5, '#365679', 1.8),
    shape('#75becf', 'M9 12H17L11 19H9ZM23 12H30L25 18H23Z'),
    line(paper, 'M16 12V20M24 12V20', 2),
    rect(15, 7, 10, 4, .8, ink), line(gold, 'M17 9H22', 1.2),
    rect(6, 22, 28, 4, 0, '#2874b5'), rect(7, 27, 26, 1.5, 0, '#438cc0'),
    dot(11, 24.5, 2.5, light, 1.6), dot(29, 24.5, 2.5, light, 1.6),
    rect(16, 29, 8, 4, .7, '#577180', 1.6));

  add('school',
    rect(4, 15, 32, 20, .5, '#eac38d', 2),
    rect(3, 12, 34, 5, .8, teal, 2), line('#77cab1', 'M5 14H34', 1.3),
    ...[6, 28].map(x => group('translate(' + x + ' 20)',
      rect(0, 0, 6, 5, 0, '#5691ac', 1.4), rect(0, 8, 6, 5, 0, '#5691ac', 1.4),
      line('#b1e6e3', 'M1 3 3 1M1 11 3 9', 1.4))),
    shape(paper, 'M14 35V9L20 5 26 9V35Z', 1.8),
    shape(red, 'M10 11 20 3 30 11Z', 2), line('#ffc376', 'M15 9 20 5', 1.3),
    dot(20, 16, 5.3, light, 1.8), line(ink, 'M20 13V16L22 17', 1.5),
    rect(16, 26, 8, 9, .6, '#437088', 1.6), line(sky, 'M20 27V34', 1.3),
    line(ink, 'M3 36H37', 2));

  add('chalk',
    shape('#ed746b', 'M13 30 29 12Q33 9 36 15L20 34Z', 2),
    line('#ffc0a3', 'M20 26 31 13', 2), dot(16.5, 32, 4, '#fcb092', 1.7),
    shape('#bfd1d2', 'M4 26 22 5Q28 2 31 10L12 32Z', 2.2),
    shape(paper, 'M5 26 23 6Q27 5 29 8L10 30Z'), dot(8, 29, 4.6, '#fffcf0', 1.8),
    dot(27, 31, 1.7, paper, 1), dot(31, 28, 1.1, paper, .8), dot(32, 35, 1.7, paper, 1));

  add('sling',
    shape('#c87943', 'M7 8 13 6 18 16 28 9 33 13 21 23 20 35 12 37 14 22Z', 2.3),
    shape('#824337', 'M18 23 30 12 32 13 20 23 19 34 16 35Z'),
    line('#ffc779', 'M11 10 16 19M16 23 15 32M21 17 27 13'),
    line(ink, 'M10 7 23 7 31 10', 5), line(red, 'M10 7 23 7 31 10', 2.2),
    rect(17, 4, 8, 6, 2, '#654243', 1.8),
    dot(10, 7, 3.5, gold, 2), dot(31, 10.5, 3.5, gold, 2),
    line(ink, 'M14 26 20 27M14 29 20 30M13 32 19 33', 1.6),
    dot(30, 30, 4.6, '#8da9b3', 2), dot(28.5, 28.5, 1.4, paper));

  const wipe = (rare = false) => [
    shape('#275186', 'M3 19 27 10 37 17V26L13 35 3 29Z', 2.2),
    shape('#477fba', 'M4 21 13 26 36 18V22L13 31 4 26Z'),
    shape('#e58437', 'M3 15 28 6 37 12V18L13 27 3 21Z', 2),
    shape('#ffbf51', 'M3 15 28 6 37 12 13 21Z', 1.7),
    line(light, 'M6 15 27 7.5M14 23 30 17', 1.3),
    shape(rare ? '#ffde78' : '#31586d', 'M11 12 11 9 19 6 28 12 28 16 21 19 20 15 14 11Z', 1.7),
    line(rare ? paper : '#89c8b8', 'M14 9 19 8 26 13'),
    line(ink, 'M13 21V34', 1.6), line(sky, 'M16 29 26 25', 1.3)
  ];
  add('wipe', ...wipe());
  add('eraser', ...wipe(true),
    line(gold, 'M5 24 13 29 35 21', 2.2),
    star(8, 8), star(32, 31), star(22, 35, .5));

  const lunch = [
    rect(3, 11, 34, 23, 6, '#9d3735', 2.2),
    line('#ed7457', 'M5 24V28Q5 31 9 31H24'),
    rect(3, 6, 34, 22, 6, red, 2),
    rect(5, 8, 30, 18, 4, '#753538', 1.4),
    rect(6, 9, 15, 16, 3, paper),
    line('#e1d2ae', 'M8 12H10M17 11V12M8 20V21M15 23H18', 1.6),
    dot(13.5, 17, 3.9, '#c73840'), dot(12.4, 15.5, 1.1, '#ff9682'),
    rect(22, 9, 8, 8, 1.5, gold), line(light, 'M24 11H28M24 14H28', 1.7),
    shape('#91c750', 'M21 24 23 17 26 20 28 16 31 21 33 18 34 24Z'),
    dot(32, 13, 2.5, '#6cab56'), dot(31, 16, 2.6, '#47915a'),
    line('#fc7450', 'M26 23 32 20', 5), line('#ffcb88', 'M27 21 28 23M30 20 31 22', 1.3)
  ];
  add('bento', ...lunch);
  add('box', ...lunch,
    line(gold, 'M4.5 22V12Q4.5 7.5 9 7.5H31Q35.5 7.5 35.5 12V22M6 28Q7 31 11 31H29Q33 31 34 28', 2),
    star(32, 8), star(8, 31), star(33, 34, .56));

  add('board',
    rect(3, 6, 34, 26, 1, '#d39553', 2.1),
    rect(6, 9, 28, 20, 0, '#236656', 1.6),
    shape('#2b7e68', 'M7 10H26L21 20 7 24Z'),
    line(paper, 'M10 20 13 14 16 20M11 18H15M19 16H23M19 19H23M26 15Q30 12 30 16L26 20H30', 1.8),
    line('#ffc88c', 'M10 24Q18 21 29 23'),
    rect(3, 30, 34, 4, .6, '#edb564', 2),
    rect(9, 27, 7, 3, 1, paper, 1.2), rect(18, 27, 5, 3, .7, '#ff8b84', 1.2),
    rect(25, 25, 8, 5, .5, '#4785b6', 1.4), line(gold, 'M26 26H32', 1.6));

  add('door',
    rect(7, 8, 25, 28, .5, '#5a4051', 2.1),
    shape('#c17c44', 'M7 8 27 12V37L7 35Z', 2.2),
    shape('#f0bf79', 'M9 10 24 13V34L9 32Z'),
    shape('#69a3b6', 'M11 13 23 15V24L11 23Z', 1.7),
    shape('#b2e6e4', 'M12 14 18 15 12 21ZM16 22 22 16V18L18 22Z'),
    dot(22, 29, 2.2, gold, 1.6),
    group('translate(18 0) scale(.42)', ...wipe()),
    line(ink, 'M35 6 37 4M35 10H37M34 14 36 16', 2.3),
    line(gold, 'M35 6 37 4M35 10H37M34 14 36 16', 1.2));

  add('lawyer',
    rect(18, 7, 4, 26, 1, gold, 2),
    shape('#c37839', 'M14 30H26L31 34V36H9V34Z', 2),
    line(gold, 'M13 33H26', 2),
    line(ink, 'M7 10Q13 10 20 7Q27 10 33 10', 5),
    line(gold, 'M7 10Q13 10 20 7Q27 10 33 10', 2.2),
    ...[9, 31].map(x => group('translate(' + x + ' 10)',
      line(ink, 'M-6 12 0 0 6 12', 3.1), line(light, 'M-6 12 0 0 6 12', 1.2),
      shape(gold, 'M-6 11H6Q5 17 0 17T-6 11Z', 2), line(light, 'M-4 13H3', 1.3))),
    dot(20, 7, 4, gold, 1.9), dot(20, 7, 1.9, red));

  add('coin',
    dot(20, 21, 16.5, '#8da1b3', 2.1), dot(20, 19, 16, '#d0dfe1', 2.1),
    shape('#f6fffe', 'M5 17Q8 3 23 4L27 6 10 29Q5 25 5 17Z'),
    dot(20, 19, 13.4, 'none', 1.2), dot(20, 19, 12.2, '#e8f4ec'),
    line('#9eabb2', 'M14 28Q21 33 28 26', 1.6),
    line(ink, 'M10 16 13 14V24M11 24H15', 2.2),
    rect(17, 14, 5.5, 10, 2.7, 'none', 2.1), rect(25, 14, 5.5, 10, 2.7, 'none', 2.1),
    line('#74959d', 'M18 10H22', 1.6));

  add('phone',
    group('rotate(11 20 20)',
      rect(24, 2, 3, 10, 1, '#5c738b', 1.8),
      rect(10, 4, 19, 19, 3, '#b9cdd8', 2.2),
      rect(13, 8, 13, 11, 1, teal, 1.6),
      shape(sky, 'M14 9H25V13L19 18H14Z'), line(paper, 'M15 14 19 10', 1.6),
      line(ink, 'M18 6H21', 1.1),
      shape('#e8ece1', 'M11 20H28L31 33Q31 36 28 36H11Q8 36 8 33Z', 2.2),
      line('#82a4bd', 'M11 34H28', 1.5), dot(19.5, 23, 3.1, '#487aa3', 1.4),
      line('#3b9060', 'M13 23H15', 2), line(red, 'M24 23H26', 2),
      ...[12, 18.5, 25].map(x => line(ink, `M${x} 28h2m-2 3h2`, 1.8))));

  add('tea',
    shape('#c5d6d8', 'M10 5H30V8L32 11V32L29 37H11L8 32V11L10 8Z', 2.1),
    rect(9, 10, 22, 22, 2, '#50883e'), rect(12, 10, 14, 22, 1, '#a4c854'),
    line(light, 'M10 12H30M10 30H30', 1.8),
    shape('#247459', 'M14 26Q10 17 26 15Q28 25 14 26Z', 1.6),
    line('#e7ed96', 'M12 28 22 19M18 23 18 20M18 23 22 23', 1.5),
    line(paper, 'M11 14V21M12 34H23', 1.5),
    rect(8.5, 3, 23, 4, 2, '#e4efea', 1.8), line('#748d9e', 'M15 5H22', 1.5),
    shape(sky, 'M31 18Q38 26 32 28Q26 28 31 18Z', 1.5), dot(31, 25, 1.1, paper));

  add('sportsDrink',
    group('rotate(12 20 20)',
      shape('#ace1ec', 'M15 7H25V10L30 14V18L29 20V28L31 31V34Q31 37 27 37H13Q9 37 9 34V31L11 28V20L10 18V14L15 10Z', 2.2),
      shape('#57a4c2', 'M24 11 29 15 27 27 30 32V34L25 36 21 35 24 31Z'),
      rect(10, 16, 20, 13, 1, '#2160b5', 1.6),
      shape(paper, 'M11 25 26 17 22 22 29 20 15 28 19 23Z'),
      line('#f3fcff', 'M13 14 17 11M12 32V34H19M23 32H26', 1.8),
      rect(13.5, 3, 13, 5, 1.5, '#3478ca', 2), line(sky, 'M16 5H22', 1.3)));

  add('milk',
    shape('#fffcf1', 'M7 14 13 7V3H30V7L34 14V33L26 37 7 34Z', 2.2),
    shape('#aac3cf', 'M26 14 30 7 34 14V33L26 37Z', 1.7),
    shape('#2067aa', 'M7 14 13 7H30L26 14Z', 1.7),
    line('#91d2f0', 'M13 12 15 9H26', 1.4),
    shape('#2377bc', 'M8 27Q13 24 17 29L25 27V36L8 33Z'),
    shape('#124a88', 'M27 27 33 24V32L27 35Z'),
    shape('#73d6f3', 'M16 16Q24 24 17 26Q10 26 16 16Z', 1.3),
    dot(15.5, 23, 1.05, paper), line(paper, 'M10 31 19 33', 1.6));

  add('candy',
    shape('#ffab65', 'M11 19 3 18V25L6 26 4 29 8 34 15 28ZM29 21 37 22V15L34 14 36 11 32 6 25 12Z', 2.1),
    line('#bc5139', 'M7 23 13 24 8 28M33 17 27 16 32 12'),
    dot(20, 20, 10.7, '#eb5557', 2.2),
    shape(paper, 'M11 17Q17 12 19 10L23 11Q19 13 11 23ZM16 29Q21 20 29 16L30 20Q23 24 20 30Z'),
    line('#ffcf92', 'M15 15Q17 13 20 13', 2.2));

  // The winning kinako sweet has a red-tipped toothpick. The ice divides in two.
  add('snack0',
    line(ink, 'M6 35 30 9', 6), line('#ffc979', 'M6 35 30 9', 3),
    line(red, 'M5 36 7 34', 3),
    shape('#cf7b39', 'M9 23 13 17 16 17 18 13 22 11 24 7 30 4 36 9 35 14 30 19 27 19 25 24 19 29 14 29Z', 2.2),
    shape('#f2b654', 'M10 23 14 18 17 18 19 14 23 12 25 8 30 5 34 9 31 14 26 15 25 19 20 20 18 26 13 26Z'),
    line('#fff1a1', 'M13 22 15 20M20 16 22 15M26 10 29 8', 2),
    line('#aa5d32', 'M20 23H21M23 17H24M29 12V11M16 24V23', 1.6),
    dot(28, 28, 1.6, gold, 1), dot(23, 32, 1.2, gold, 1), dot(34, 22, 1.4, gold, 1));

  add('snack1',
    shape('#d79348', 'M3 16H37V24C37 37 3 37 3 24Z', 2.1),
    line('#7b462f', 'M4 21C5 32 35 32 36 21', 2.4),
    line('#ffe9a1', 'M5 25C8 32 32 32 35 25', 1.6),
    shape('#ffe6a2', 'M3 16C3 2 37 2 37 16S3 30 3 16Z', 2.1),
    line('#884231', 'M9 14Q18 8 25 11L13 19 31 14Q30 18 24 20', 3.5),
    line('#c6784c', 'M12 13Q17 10 22 11M24 16 29 15', 1.3),
    dot(10, 19, 1.1, '#c37c43'), dot(19, 21, 1.1, '#c37c43'));

  add('snack2',
    shape(red, 'M6 4 10 6 14 4 18 6 22 4 26 6 30 4 34 6 32 12Q36 20 33 30L35 36 30 34 26 36 22 34 18 36 14 34 10 36 5 34 7 29Q4 19 7 11Z', 2.1),
    shape('#ae3342', 'M30 10 32 17 32 29 26 30Q31 19 28 12Z'),
    line('#ffbd79', 'M9 9H31M8 31H31M9 13 8 21', 1.8),
    shape('#ffda65', 'M10 15Q19 9 30 13L29 17Q19 15 11 20Z'),
    shape('#ffcb52', 'M10 24Q13 16 23 20L21 27Q14 32 10 24Z', 1.3),
    shape('#ffe986', 'M17 26Q19 16 29 19Q31 23 26 27Q22 30 17 26Z', 1.3),
    line(paper, 'M21 24 25 21M13 24 16 22', 1.6));

  add('snack3',
    group('rotate(18 20 20)',
      rect(13, 19, 5, 17, 2.5, '#f5b36c', 1.9),
      rect(22, 19, 5, 17, 2.5, '#f5b36c', 1.9),
      shape('#3495bf', 'M9 26V10Q9 4 14 4H26Q31 4 31 10V26H21L20 24 19 26Z', 2.2),
      shape('#78ddf2', 'M10 23V10Q10 5 14 5H26L29 7V23Z'),
      line('#2285a8', 'M20 6V24', 2.2),
      line('#cbfbff', 'M12 16V10Q12 7 15 7M23 7V21', 2.3),
      dot(12, 20, 1.3, '#eaffff')));

  add('shield',
    rect(6, 5, 25, 31, 2, '#bdad91', 2.1),
    line(paper, 'M10 33H30', 2),
    rect(6, 4, 25, 27, 2, teal, 2.1),
    line('#60b5ac', 'M9 6V29M12 6H27'),
    rect(13, 9, 15, 9, 1, paper, 1.6),
    line(ink, 'M16 12H25M16 15H22', 1.2),
    line(gold, 'M12 19V29L14 27 16 29V19', 1.7),
    shape(gold, 'M19 21 28 18 37 21V26Q37 33 28 37 19 33 19 26Z', 2.1),
    shape('#3e7fa9', 'M22 23 28 21 34 23V26Q34 31 28 34 22 31 22 26Z'),
    line(paper, 'M25 27 27 29 31 25', 2));

  add('watch',
    rect(16, 3, 8, 4, 1, gold, 2), rect(18, 6, 4, 6, .5, '#ad653d', 1.8),
    shape('#d87a4b', 'M27 13 31 8 35 11 31 16Z', 1.8),
    dot(20, 23, 14.5, '#d8873a', 2.2), dot(20, 22, 13, gold), dot(20, 22, 10.8, paper, 1.6),
    shape('#ffb8a1', 'M20 22V12Q27 12 29 17Z'),
    line('#437180', 'M20 13V15M20 29V31M11 22H13M27 22H29', 1.6),
    line(ink, 'M20 16V22L15 25', 2.2),
    line(red, 'M20 22 26 18', 1.7), dot(20, 22, 2, red, 1.2),
    line(light, 'M9 16 12 13M8 19V20', 1.4));

  const slipper = [
    rect(0, 0, 14, 28, 7, '#66353a', 2.2),
    rect(1, 1, 12, 24, 6, '#cc8964'), rect(3, 3, 8, 20, 4, '#efb783'),
    shape('#9c4835', 'M0 15V7Q0 0 7 0T14 7V15Q7 10 0 15Z', 1.9),
    shape('#c96645', 'M1 12V7Q1 1 7 1T12 12Q7 9 1 12Z'),
    line('#ffc282', 'M3 8Q3 4 7 3M3 11Q7 9 11 11', 1.5)
  ];
  add('slipper', group('translate(3 8) rotate(-9 7 14)', ...slipper),
    group('translate(21 4) rotate(11 7 14)', ...slipper));

  add('answer',
    group('rotate(-8 20 20)',
      shape('#c6d2d4', 'M8 4H25L32 11V36H8Z', 2.2),
      shape(paper, 'M9 5H25L30 10V33H9Z'),
      shape('#93b9c3', 'M25 4V11H32Z', 1.7),
      line(ink, 'M12 10H21', 2),
      line('#718e99', 'M12 15H25M12 20H21M12 25H19M12 30H24', 1.6),
      line(red, 'M19 13 21 15 24 12M15 18 17 20 19 17', 1.7)),
    dot(27, 25, 9.3, paper, 1.7),
    line(red, 'M24 19Q27 15 30 19Q35 19 34 24Q37 27 32 29Q31 34 27 31Q23 34 22 29Q17 27 20 24Q19 19 24 19Z', 1.6),
    line(red, 'M23 25 26 28 31 22', 2));

  add('ruler',
    shape('#b66637', 'M3 27 27 3 37 13V16L15 37H12L3 30Z', 2.2),
    shape('#ffd367', 'M3 27 27 3 37 13 13 37Z', 1.9),
    line('#fff4c7', 'M11 28 29 10', 2.2),
    line('#79412b', 'M7 24 10 27M10 21 12 23M13 18 16 21M16 15 18 17M19 12 22 15M22 9 24 11M25 6 28 9', 1.5),
    line('#bc4732', 'M16 33 13 30M28 21 25 18', 2.1), dot(32, 13, 1.7, paper, 1.4));

  add('stamp',
    rect(4, 24, 29, 10, 2, '#c73831', 2.2),
    rect(4, 21, 29, 9, 2, '#694038', 2), rect(6, 22, 24, 4, 1, '#ad6843'),
    shape('#9c462d', 'M10 21Q17 17 11 11C5 0 32 0 26 11Q20 17 27 21Z', 2.1),
    shape('#d87840', 'M13 19Q18 16 12 10Q10 5 19 5L21 6Q18 14 22 19Z'),
    line('#ffb873', 'M14 9Q14 7 18 7M8 24H15', 1.7),
    dot(29, 29, 8, paper, 2), dot(29, 29, 6.4, '#df3c30'),
    line(paper, 'M28 26 25.5 27V32L28 31M26 29H28M30 33V26H32.5V31H31.5', 1.2));

  add('disk',
    shape('#214e79','M4 3H30L36 9V37H4Z',2.2),
    rect(9,3,19,13,1,'#a6b8bd',1.6),rect(20,5,5,9,.4,ink),
    rect(8,20,24,16,1,paper,1.5),rect(9,21,22,4,0,red),
    line('#73949d','M11 29H27M11 32H21',1.25),dot(33,17,1,gold));
  add('prev', shape(paper, 'M3 20 20 4V13H36V27H20V36Z', 2.3),
    line('#b88b4d', 'M8 20 16 13M22 17H32', 2));
  add('next', shape(ink, 'M37 20 20 4V13H4V27H20V36Z', 2.3),
    line('#85c8ce', 'M32 20 24 13M18 17H8', 2));
  globalThis.JohokuIcon = id => icons[id] || '';
})();
