const { chromium } = require('playwright');
const { Account } = require('../models');

// Helper to convert raw cookie string to Playwright cookie objects
const parseRawCookies = (cookieString) => {
  try {
    // Hỗ trợ nếu người dùng copy cookie dạng JSON từ extension (như EditThisCookie, J2Team Security)
    if (cookieString.trim().startsWith('[')) {
      const parsed = JSON.parse(cookieString);
      return parsed.map(c => ({
        name: c.name,
        value: c.value,
        domain: c.domain || '.facebook.com',
        path: c.path || '/',
        secure: true
      }));
    }
  } catch(e) {
    console.log('Không phải định dạng JSON cookie, chuyển sang parse dạng Text thuần');
  }

  return cookieString.split(';').map(cookie => {
    const [name, ...rest] = cookie.trim().split('=');
    if (!name) return null;
    const value = rest.join('=');
    return {
      name: name.trim(),
      value: value ? value.trim() : '',
      domain: '.facebook.com',
      path: '/',
      secure: true,
    };
  }).filter(c => c && c.name && c.value);
};

// Helper for human-like delay between actions
const randomDelay = (min = 3000, max = 8000) => {
  return new Promise(resolve => setTimeout(resolve, Math.floor(Math.random() * (max - min + 1)) + min));
};

// Khởi tạo trình duyệt
const initBrowser = async (headless = true) => {
  const browser = await chromium.launch({ 
    headless: headless,
    args: [
      '--disable-notifications', // Chặn popup thông báo
      '--disable-blink-features=AutomationControlled' // Chống detect bot cơ bản
    ]
  });
  
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    viewport: { width: 1366, height: 768 },
    locale: 'vi-VN', // Setup locale VN để khớp với text "Bạn đang nghĩ gì?"
  });

  return { browser, context };
};

// Hàm kiểm tra Account (Cookie)
exports.testAccountLogin = async (cookieString) => {
  let browserInstance;
  try {
    const cookies = parseRawCookies(cookieString);
    const { browser, context } = await initBrowser(true);
    browserInstance = browser;
    
    await context.addCookies(cookies);
    const page = await context.newPage();
    
    await page.goto('https://www.facebook.com', { waitUntil: 'domcontentloaded' });
    await randomDelay(2000, 4000); 
    
    const isLoginFormPresent = await page.locator('input[name="email"]').isVisible();
    if (isLoginFormPresent) {
      return { success: false, message: 'Cookie might be invalid or expired.' };
    }

    const title = await page.title();
    return { success: true, message: 'Successfully logged in!', title };
  } catch (error) {
    return { success: false, message: error.message };
  } finally {
    if (browserInstance) await browserInstance.close();
  }
};

// Hàm Automation: Đăng bài vào Facebook Group
exports.postToGroup = async (accountId, groupId, content, headless = true) => {
  let browserInstance;
  try {
    // 1. Đọc Cookie từ Database
    const account = await Account.findByPk(accountId);
    if (!account) {
      return { success: false, message: 'Không tìm thấy tài khoản trong Database' };
    }
    
    if (account.status !== 'Live') {
      return { success: false, message: 'Tài khoản đang không ở trạng thái Live' };
    }

    const cookies = parseRawCookies(account.cookie);

    // 2. Khởi tạo trình duyệt (headless mode tuỳ chỉnh)
    const { browser, context } = await initBrowser(headless);
    browserInstance = browser;
    
    // Inject Cookie vào context
    await context.addCookies(cookies);
    const page = await context.newPage();

    // 3. Truy cập thẳng URL nhóm
    const groupUrl = `https://www.facebook.com/groups/${groupId}`;
    console.log(`Đang truy cập nhóm: ${groupUrl}`);
    await page.goto(groupUrl, { waitUntil: 'domcontentloaded' });
    
    // Delay mô phỏng thời gian đọc trang
    await randomDelay(3000, 5000);

    // Kiểm tra xem có bị checkpoint/văng login không
    const isLoginForm = await page.locator('input[name="email"]').isVisible();
    if (isLoginForm) {
      // Cập nhật trạng thái account thành Die
      await account.update({ status: 'Die' });
      return { success: false, message: 'Cookie đã chết. Tài khoản bị checkpoint hoặc văng login.' };
    }

    console.log('Bắt đầu quy trình giả lập đăng bài...');

    // 4. Tìm và click vào vùng "Bạn đang nghĩ gì?" (Create post)
    // Cập nhật Selector rộng hơn cho nhiều phiên bản Facebook (VN/EN)
    const triggerSelectors = [
      'div[role="button"]:has-text("Bạn đang nghĩ gì")',
      'div[role="button"]:has-text("Write something")',
      'div[role="button"]:has-text("Viết gì đi")',
      'div[role="button"]:has-text("Tạo bài viết")',
      'div[role="button"]:has-text("Create a public post")',
      'span:has-text("Bạn đang nghĩ gì")',
      'span:has-text("Write something")'
    ].join(', ');

    const createPostTrigger = page.locator(triggerSelectors).first();
    await createPostTrigger.waitFor({ state: 'visible', timeout: 15000 });
    await createPostTrigger.click();

    // Chờ popup nhập nội dung hiện ra (delay ngẫu nhiên 3-6s)
    await randomDelay(3000, 6000);

    // 5. Tìm ô nhập văn bản (Textbox contenteditable)
    const textBox = page.locator('div[role="textbox"][contenteditable="true"]').last();
    await textBox.waitFor({ state: 'visible' });
    
    // Giả lập click vào textbox trước khi gõ
    await textBox.click();
    await randomDelay(1000, 3000);
    
    // Xử lý Spin Content để chống spam trùng lặp nội dung
    const { spinText } = require('../utils/textUtils');
    const finalContent = spinText(content);
    
    // Giả lập gõ phím như người thật (type character by character)
    console.log(`Đang gõ nội dung (có thể mất thời gian do văn bản dài)...`);
    // Xoá nội dung cũ nếu có
    await textBox.fill(''); 
    
    // Facebook Lexical editor có thể bị đơ và văng Timeout nếu dùng type() cho đoạn text quá dài.
    // Thay vào đó, ta sẽ click để focus, sau đó dùng insertText (giống hệt việc người dùng ấn Ctrl+V paste nội dung)
    await textBox.click();
    await page.keyboard.insertText(finalContent);

    // Chờ sau khi dán xong để giống người đang dò lỗi chính tả
    await randomDelay(2000, 4000);

    // 6. Nhấn nút "Đăng" (Post)
    console.log('Chuẩn bị nhấn Đăng...');
    const postButton = page.locator('div[role="button"][aria-label="Đăng"], div[role="button"][aria-label="Post"], span:has-text("Đăng"), span:has-text("Post")').last();
    
    // Chờ nút khả dụng (nhất là nếu có link preview)
    await randomDelay(2000, 4000);
    await postButton.click();

    // 7. Chờ bài viết đăng thành công (Delay chờ FB request)
    console.log('Chờ xác nhận đăng bài...');
    
    let postLink = `https://www.facebook.com/groups/${groupId}?sorting_setting=CHRONOLOGICAL`;
    try {
      // Cố gắng bắt link của bài viết vừa đăng từ Toast thông báo ở góc dưới màn hình
      const toastLink = page.locator('div[role="alert"] a, a:has-text("Xem bài viết"), a:has-text("View post")').first();
      await toastLink.waitFor({ state: 'visible', timeout: 6000 });
      const href = await toastLink.getAttribute('href');
      if (href) {
        postLink = href.startsWith('/') ? `https://www.facebook.com${href}` : href;
      }
    } catch (e) {
      console.log('Không bắt được link trực tiếp (Có thể do nhóm duyệt bài). Dùng link nhóm.');
    }

    await randomDelay(2000, 3000); 

    return { success: true, message: 'Đăng bài thành công', postLink };

  } catch (error) {
    console.error('Lỗi khi đăng bài:', error);
    // Chụp lại màn hình khi lỗi để dễ debug xem FB đang hiển thị gì
    try {
      if (browserInstance && browserInstance.contexts().length > 0) {
        const pages = browserInstance.contexts()[0].pages();
        if (pages.length > 0) {
          await pages[0].screenshot({ path: 'public/error_screenshot.png', fullPage: true });
          console.log('Đã lưu ảnh lỗi tại: public/error_screenshot.png');
        }
      }
    } catch(e) {}
    
    return { success: false, message: `Lỗi Automation: ${error.message} (Đã chụp ảnh màn hình lưu tại public/error_screenshot.png)` };
  } finally {
    if (browserInstance) {
      await browserInstance.close();
    }
  }
};
