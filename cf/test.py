from playwright.sync_api import sync_playwright
U='http://localhost:4174/'
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(); errs=[]; g.on('pageerror',lambda e:errs.append(str(e))); g.on('dialog',lambda d:d.accept())
    g.goto(U); g.get_by_role('link',name='Get Started').first.click()
    g.goto(U+'#tasks'); g.get_by_role('button',name='Add assignment').click()
    g.get_by_label('Title').fill('Test task'); g.get_by_label('Subject').fill('Math'); g.get_by_label('Due date').fill('2030-01-01'); g.get_by_role('button',name='Save').click()
    g.locator('article',has_text='Test task').get_by_label('Edit').click(); g.get_by_label('Title').fill('Edited task'); g.get_by_role('button',name='Save').click()
    g.reload(); g.get_by_label('Search').fill('Edited'); assert g.locator('article').count()==1; print('assignment create/edit/search/persist ok')
    g.goto(U+'#attendance'); t=g.locator('article',has_text='Linear Algebra').inner_text(); assert '70%' in t and 'Below 75%' in t; print('attendance ok')
    g.goto(U+'#grades'); assert '3.50' in g.locator('main').inner_text(), g.locator('main').inner_text(); print('gpa ok')
    g.get_by_label('Toggle theme').click(); g.reload(); assert g.locator('html').get_attribute('data-theme')=='dark'; print('theme ok')
    g.set_viewport_size({'width':375,'height':760})
    for r in ['','dashboard','classes','tasks','exams','attendance','grades','notes','focus','settings']:
        g.goto(U+'#'+r); g.wait_for_timeout(100); w=g.evaluate('document.documentElement.scrollWidth'); assert w<=375,(r,w)
    g.goto(U+'#dashboard'); g.screenshot(path='m.png'); print('mobile ok; errors:',errs)
