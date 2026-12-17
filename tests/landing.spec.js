import {test,expect} from '@playwright/test';
async function checkLanding(page) {
  const button = page.getByRole('button',{name:'Оставить заявку'});
  await expect(button).toBeVisible();
  await expect(button).toHaveCSS('background-color','rgb(22, 163, 74)');
  await expect(button).toHaveCSS('color','rgb(255, 255, 255)');
  await button.click();
  await expect(page.locator('output')).toHaveText('Заявка принята');
  const details = page.locator('#details');
  await expect(details).toHaveCSS('background-color','rgb(255, 255, 255)');
  await details.click();
  await expect(page.locator('output')).toContainText('Мурманске');
  await expect(page.locator('output')).toHaveText('День 1 · Встреча в Мурманске');
  await expect(page.locator('h1')).toHaveCSS('color','rgb(17, 44, 55)');
}

test('landing actions and colors',async ({page})=>{
  await page.goto('./');
  await checkLanding(page);
  if (process.env.TEST_PAGES === '1') {
    await page.reload();
    await checkLanding(page);
  }
});

if (process.env.TEST_PAGES === '1') {
  test('Pages serves relative assets on visit and reload', async ({page, request, baseURL}) => {
    expect((await request.get('/')).status()).toBe(404);
    const responses = new Map();
    page.on('response', response => responses.set(response.url(), response.status()));
    for (const reload of [false, true]) {
      responses.clear();
      if (reload) await page.reload();
      else await page.goto('./');
      for (const [selector, attribute] of [['link[rel="stylesheet"]', 'href'], ['script[type="module"]', 'src']]) {
        const path = await page.locator(selector).getAttribute(attribute);
        expect(path).toMatch(/^\.\/assets\//);
        expect(responses.get(new URL(path, baseURL).href)).toBe(200);
        expect((await request.get(path.slice(1))).status()).toBe(404);
      }
    }
  });
}

const actions = [
  ['#cta', 'Заявка принята'],
  ['#details', 'День 1 · Встреча в Мурманске']
];

test('each button follows the mouse and returns without moving its neighbor', async ({page}) => {
  await page.goto('./');
  for (const [selector, message] of actions) {
    const button = page.locator(selector);
    const neighbor = page.locator('nav button:not(' + selector + ')');
    const before = await neighbor.boundingBox();
    const {x, y, width, height} = await button.boundingBox();
    await page.mouse.move(x + width / 2, y + height / 2);
    await page.mouse.move(x + width - 10, y + height / 2);
    await expect.poll(async () => (await button.boundingBox()).x).toBeGreaterThan(x + 2);
    expect((await button.boundingBox()).x).toBeLessThanOrEqual(x + 4);
    expect(await neighbor.boundingBox()).toEqual(before);
    await page.mouse.down();
    await page.mouse.up();
    await expect(page.locator('output')).toHaveText(message);
    await page.mouse.move(10, 10);
    await expect.poll(async () => (await button.boundingBox()).x).toBe(x);
  }
});

test('scrolling the button away from a stationary mouse clears its offset', async ({page}) => {
  await page.setViewportSize({width: 1280, height: 300});
  await page.goto('./');
  const button = page.locator('#cta');
  await button.evaluate(element => new Promise(resolve => {
    window.addEventListener('scroll', () => resolve(), {once: true});
    element.scrollIntoView({block: 'center', behavior: 'instant'});
  }));
  await expect(button).toBeInViewport({ratio: 1});
  const {x, y, width, height} = await button.boundingBox();
  const cursorY = y + height / 2;
  await page.mouse.move(x + width - 10, cursorY);
  await expect.poll(async () => (await button.boundingBox()).x).toBeGreaterThan(x + 2);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(async () => (await button.boundingBox()).y).toBeGreaterThan(cursorY);
  await expect.poll(async () => (await button.boundingBox()).x).toBe(x);
});

async function sampleOpacity(sky) {
  return sky.evaluate(element => {
    const animations = element.getAnimations();
    const sample = time => {
      for (const animation of animations) animation.currentTime = time;
      return Number(getComputedStyle(element).opacity);
    };
    return [sample(0), sample(3000)];
  });
}

async function snowPixels(page, time) {
  await page.evaluate(ms => {
    for (const animation of document.getAnimations()) {
      if (animation instanceof CSSTransition) continue;
      animation.pause();
      animation.currentTime = ms;
    }
  }, time);
  const png = await page.screenshot({scale: 'css'});
  return page.evaluate(async data => {
    const image = new Image();
    image.src = 'data:image/png;base64,' + data;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0);
    const {data: pixels} = context.getImageData(0, 0, canvas.width, canvas.height);
    // Record viewport coordinates of the #edfaff snow band below the aurora.
    const positions = [];
    for (let i = 4 * canvas.width * Math.ceil(canvas.height * 0.52); i < pixels.length; i += 4) {
      if (pixels[i] === 237 && pixels[i + 1] === 250 && pixels[i + 2] === 255) {
        positions.push(i / 4);
      }
    }
    return positions;
  }, png.toString('base64'));
}

for (const width of [390, 1280]) {
  test('aurora moves independently of snow at width ' + width, async ({page}) => {
    await page.setViewportSize({width, height: 850});
    await page.goto('./');
    const sky = page.locator('.aurora');
    await expect(sky).toHaveCSS('pointer-events', 'none');
    await expect(sky).toHaveCSS('animation-name', 'shimmer');
    await expect(sky).toHaveCSS('animation-play-state', 'running');
    const [first, second] = await sampleOpacity(sky);
    expect(second).not.toBe(first);
    const snow = () => page.locator('body').evaluate(body => {
      const style = getComputedStyle(body);
      return [style.backgroundImage, style.backgroundPosition, style.backgroundSize, style.transform];
    });
    const initial = await snow();
    expect(initial[0]).toContain('rgb(237, 250, 255)');
    const visibleSnow = await snowPixels(page, 0);
    expect(visibleSnow.length).toBeGreaterThan(width);
    expect(await snowPixels(page, 1730)).toEqual(visibleSnow);
    const start = (await sky.boundingBox()).x;
    const position = async () => (await sky.boundingBox()).x;
    await page.mouse.move(10, 100);
    await expect.poll(position).toBeLessThan(start);
    await page.mouse.move(width - 10, 100);
    await expect.poll(position).toBeGreaterThan(start);
    expect(await snow()).toEqual(initial);
    expect(await snowPixels(page, 3000)).toEqual(visibleSnow);
    await page.emulateMedia({reducedMotion: 'reduce'});
    await expect(sky).toHaveCSS('animation-name', 'none');
    const [before, after] = await sampleOpacity(sky);
    expect(after).toBe(before);
    await expect(sky).toBeVisible();
    await expect(sky).toHaveCSS('transform', 'none');
    expect(await snowPixels(page, 0)).toEqual(visibleSnow);
    for (const [selector] of actions) {
      const button = page.locator(selector);
      await button.hover({position: {x: 15, y: 25}});
      await expect(button).toHaveCSS('transform', 'none');
    }
    expect(await position()).toBe(start);
    expect(await snow()).toEqual(initial);
    expect(await snowPixels(page, 1730)).toEqual(visibleSnow);
    expect(await snowPixels(page, 3000)).toEqual(visibleSnow);
    await checkLanding(page);
  });
}

test('Tab and Enter activate stationary buttons', async ({page}) => {
  await page.goto('./');
  for (const [selector, message] of actions) {
    const button = page.locator(selector);
    const before = await button.boundingBox();
    await page.keyboard.press('Tab');
    await expect(button).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('output')).toHaveText(message);
    expect(await button.boundingBox()).toEqual(before);
  }
});

test.describe('touch', () => {
  test.use({hasTouch: true, viewport: {width: 390, height: 850}});
  test('taps activate stationary buttons', async ({page}) => {
    await page.goto('./');
    for (const [selector, message] of actions) {
      const button = page.locator(selector);
      const before = await button.boundingBox();
      await button.tap();
      await expect(page.locator('output')).toHaveText(message);
      expect(await button.boundingBox()).toEqual(before);
    }
  });
});
