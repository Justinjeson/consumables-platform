export const BASE=process.env.PROTOTYPE_URL||'http://127.0.0.1:4173/';

export async function reset(page){
 await page.goto(BASE,{waitUntil:'networkidle'});
 await page.evaluate(()=>{localStorage.removeItem('haocai-prototype-v4');sessionStorage.clear();});
 await page.reload({waitUntil:'networkidle'});
}
export async function clickPage(page,id){await page.locator(`[data-page="${id}"]`).first().click();await page.waitForTimeout(80);}
export async function seedOrder(page){
 await clickPage(page,'M01');
 await page.locator('[data-action=add][data-id=p1]').first().click();
 await clickPage(page,'M03');
 await page.locator('[data-action=checkout]').click();
 await page.locator('[data-action=submit-order]').click();
 await page.waitForTimeout(100);
}
export async function loginAdmin(page){
 await page.locator('[data-view=admin]').click();
 const form=page.locator('.login-card');
 await form.locator('[name=login]').fill('admin');
 await form.locator('[name=password]').fill('prototype');
 await form.locator('button[type=submit]').click();
 await page.waitForTimeout(100);
}
export async function setupPage(page,id){
 await reset(page);
 if(id==='M01'){ /* default page is the catalog */ }
 else if(id==='M02'){await page.locator('[data-action=product][data-id=p1]').first().click();}
 else if(id==='M03'){await page.locator('[data-action=add][data-id=p1]').first().click();await page.locator('[data-action=add][data-id=p2]').first().click();await clickPage(page,'M03');}
 else if(id==='M04'){await page.locator('[data-action=add][data-id=p1]').first().click();await clickPage(page,'M03');await page.locator('[data-action=checkout]').click();}
 else if(id==='M05'){await clickPage(page,'M05');}
 else if(id==='M06'){await seedOrder(page);}
 else if(id==='M07'){await clickPage(page,'M07');}
 else if(id==='B01'){ /* login page is the default admin entry before authentication */ await page.locator('[data-view=admin]').click();}
 else {await loginAdmin(page);await clickPage(page,id);}
 await page.waitForTimeout(100);
}
export function rootFor(page,id){
 return id.startsWith('M')?page.locator('.phone-screen'):id==='B01'?page.locator('.login-page'):page.locator('.admin-content');
}
