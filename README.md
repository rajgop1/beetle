# Straight Home

A small browser game around the What If Snacks Short "Why Scientists Put a Tiny Hat on This Beetle" (https://youtube.com/shorts/rQ4rjqERUfU).

You are a dung beetle. Roll your ball 10 metres away from the pile, as straight as you can, with the Milky Way as your only compass. It takes about 75 seconds. On the way: an elephant's feet, clouds, thief beetles, two scientists with a cardboard hat, and city lights. Fresh bits of dung lie beside the line and feed the ball, so greed pulls against steering. Points = grams of dinner x how straight you pointed.

- **Steer:** left thumb, tilt, arrows or A and D, mouse, gamepad or USB joystick. **Hop on the ball:** right thumb, tap, Space, click or any trigger. Hopping on shows the way for a few seconds, kicks off a thief and shakes the hat off (three hops).
- No build step and no server code: static files, three.js r187 in `vendor/`, Montserrat in `assets/` (SIL Open Font License, `OFL.txt`). Every model, texture and sound is made in code here. There is no licensed stock material in this folder.
- `js/kit.js` is the live version of the drawing kit that rendered the film; `js/beetle.js` is the film's beetle. Slow devices drop resolution by themselves (`?lite` and `?full` force the phone and desktop level, `?scale=1` fixes the resolution).
- Run: serve this folder with any static server and open it. Check: `node tools/check.cjs http://127.0.0.1:8178/` (or one part at a time: `desk`, `walk`, `phone`).

## What is true
- Dung beetles (*Scarabaeus satyrus*) keep a straight line by the Milky Way, and beetles wearing a small cap that blocked the sky lost it: Dacke, Baird, Byrne, Scholtz and Warrant, "Dung Beetles Use the Milky Way for Orientation", Current Biology 23 (2013).
- City light throws them off: Foster and others, "Light pollution forces a change in dung beetle orientation behavior", Current Biology 31 (2021).
- Before they set off they climb on the ball and turn around to look at the sky, and other beetles do steal finished balls.
- Invented for the game: the elephant's timing, the power cut, the thief's red shell, and shaking the hat off.
