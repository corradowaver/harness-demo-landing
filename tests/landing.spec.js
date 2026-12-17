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
