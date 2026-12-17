import {test,expect} from '@playwright/test';
test('landing actions and colors',async ({page})=>{
  await page.goto('/');
  const button = page.getByRole('button',{name:'Оставить заявку'});
  await expect(button).toBeVisible();
  await expect(button).toHaveCSS('background-color','rgb(22, 163, 74)');
  await button.click();
  await expect(page.locator('output')).toHaveText('Заявка принята');
  const details = page.locator('#details');
  await expect(details).toHaveCSS('background-color','rgb(255, 255, 255)');
  await details.click();
  await expect(page.locator('output')).toContainText('Мурманске');
  await expect(page.locator('h1')).toHaveCSS('color','rgb(17, 44, 55)');
});
