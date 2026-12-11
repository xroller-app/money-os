'use strict';
/* Money OS - phase 1 client */

const I18N = {
  ar: {
    brand_sub: 'نظامك المالي الشخصي',
    auth_headline: 'كل فلوسك في مكان واحد، واضحة من أول نظرة.',
    auth_sub: 'حسابات ومحافظ، دخل ومصروف، تحويلات بين حساباتك، وتقارير تقول لك فلوسك رايحة فين.',
    point1: 'دفتر قيد مزدوج: كل قرش محسوب مرتين، والأرصدة ما بتغلطش.',
    point2: 'عربي وإنجليزي، ويشتغل على الموبايل.',
    point3: 'بياناتك في قاعدة بيانات دائمة، ومش بتتشارك مع حد.',
    login_title: 'تسجيل الدخول',
    login_sub: 'ادخل بإيميلك وكلمة السر.',
    signup_title: 'افتح حسابك',
    signup_sub: 'دقيقة واحدة وتكون جاهز.',
    email: 'الإيميل', password: 'كلمة السر', name: 'الاسم',
    login_btn: 'دخول', signup_btn: 'إنشاء الحساب',
    no_account: 'معندكش حساب؟', have_account: 'عندك حساب؟', create_one: 'افتح واحد',
    nav_dashboard: 'الداشبورد', nav_transactions: 'المعاملات', nav_accounts: 'الحسابات',
    nav_categories: 'التصنيفات', nav_reports: 'التقارير', nav_settings: 'الإعدادات',
    add_tx: 'إضافة معاملة',
    total_balance: 'إجمالي الرصيد', this_month: 'هذا الشهر',
    income: 'الدخل', expense: 'المصروف', net: 'الصافي',
    recent: 'آخر المعاملات', view_all: 'عرض الكل', no_data: 'مفيش بيانات لسه',
    six_months: 'آخر ٦ شهور',
    type_income: 'دخل', type_expense: 'مصروف', type_transfer: 'تحويل', type_opening: 'رصيد افتتاحي',
    search: 'بحث', all_types: 'كل الأنواع', all_accounts: 'كل الحسابات',
    account: 'الحساب', category: 'التصنيف', amount: 'المبلغ', date: 'التاريخ',
    description: 'الوصف', note: 'ملاحظة', save: 'حفظ', cancel: 'إلغاء', delete: 'حذف',
    from_account: 'من حساب', to_account: 'إلى حساب',
    add_account: 'إضافة حساب', account_name: 'اسم الحساب', opening_balance: 'الرصيد الافتتاحي',
    add_category: 'إضافة تصنيف', category_name_ar: 'الاسم بالعربي', category_name_en: 'الاسم بالإنجليزي',
    export_csv: 'تصدير CSV', monthly_report: 'التقرير الشهري', by_category: 'حسب التصنيف',
    settings: 'الإعدادات', language: 'اللغة', currency: 'العملة', change_password: 'تغيير كلمة السر',
    current_password: 'كلمة السر الحالية', new_password: 'كلمة السر الجديدة', logout: 'خروج',
    saved: 'تم الحفظ', error: 'حصل خطأ', reversed: 'معكوس', reverse: 'عكس القيد',
    reverse_hint: 'القيد المرحّل ما بيتمسحش ولا بيتعدل. التصحيح بعكس القيد ثم إضافة القيد الصح.',
    confirm_reverse: 'نعكس القيد ده؟ الرصيد هيرجع زي ما كان.',
    entry_detail: 'تفاصيل القيد', lines: 'أطراف القيد', no_accounts: 'أضف حساب الأول',
    wallet: 'محفظة', cash: 'نقدي', bank: 'بنك', savings: 'توفير', other: 'أخرى',
    month: 'الشهر', from: 'من', to: 'إلى', filters: 'فلترة',
    income_this_month: 'دخل الشهر', expense_this_month: 'مصروف الشهر',
    balance_short: 'الرصيد', empty_tx: 'ابدأ بإضافة أول دخل أو مصروف.',
    empty_accounts: 'أضف حساب أو محفظة جديدة.', share: 'النسبة',
    last_12: 'آخر ١٢ شهر', custom: 'مخصص', apply: 'تطبيق',
    confirm_delete_cat: 'نحذف التصنيف ده؟ القيود القديمة هتفضل زي ما هي.',
    password_changed: 'اتغيرت', need_login: 'سجل الدخول تاني', saved_ok: 'تم',
    amount_hint: 'مثال: 1250.50', transfer_note: 'التحويل مش دخل ولا مصروف، بيحرك فلوس بين حساباتك.',
    nav_planning: 'التخطيط', tab_budgets: 'الميزانيات', tab_debts: 'الديون والأقساط', tab_goals: 'أهداف الادخار', tab_subs: 'الاشتراكات',
    add_budget: 'إضافة ميزانية', budget_of: 'ميزانية', spent_of: 'من', add_debt: 'إضافة دين', debt_owe: 'عليّا', debt_owed: 'ليّا',
    party: 'الطرف', installments_count: 'عدد الأقساط', pay_installment: 'سداد القسط', remaining: 'المتبقي', next_due: 'الاستحقاق القادم',
    add_goal: 'إضافة هدف', target_amount: 'المبلغ المستهدف', contribute: 'إضافة مبلغ', goal_saved: 'المدخر',
    add_sub: 'إضافة اشتراك', cycle: 'الدورة', weekly: 'أسبوعي', monthly: 'شهري', quarterly: 'ربع سنوي', yearly: 'سنوي',
    pay_now: 'سداد الآن', alerts: 'تنبيهات', budget_over: 'تعديت الميزانية', budget_near: 'قربت من حد الميزانية',
    installment_due: 'قسط مستحق', sub_due: 'اشتراك مستحق', goal_reached: 'وصلت لهدفك', paid: 'مسدد',
    confirm_del: 'متأكد من الحذف؟', no_budgets: 'مفيش ميزانيات بعد', no_debts: 'مفيش ديون مسجلة', no_goals: 'مفيش أهداف بعد', no_subs: 'مفيش اشتراكات',
    active: 'نشط', paused: 'موقوف',
    entries: 'قيود', of: 'من', page: 'صفحة', next: 'التالي', prev: 'السابق',
    net_worth: 'صافي الثروة', assets: 'الأصول', liabilities: 'الالتزامات', receivables: 'مستحق لي',
    savings_rate: 'معدل الادخار', avg_income: 'متوسط الدخل', avg_expense: 'متوسط المصروف', cash_flow: 'التدفق النقدي',
    export_backup: 'نسخة احتياطية', export_accounts: 'تصدير الحسابات', export_planning: 'تصدير التخطيط',
    nw_hint: 'أرصدتك + اللي ليك − اللي عليك', no_flow: 'مفيش حركة كفاية لسه',
    best_month: 'أحسن شهر', worst_month: 'أصعب شهر', cumulative: 'التراكمي',
    spaces: 'المساحات', space_personal: 'شخصية', space_family: 'عيلة', space_business: 'شغل',
    create_space: 'مساحة جديدة', space_name: 'اسم المساحة', members: 'الأعضاء', add_member: 'إضافة عضو',
    member_email: 'إيميل العضو', role: 'الصلاحية', role_owner: 'مالك', role_admin: 'مدير', role_member: 'عضو', role_viewer: 'مشاهدة فقط',
    switch_space: 'تبديل', active_space: 'المساحة الحالية', leave_space: 'خروج من المساحة', remove_member: 'إزالة',
    viewer_note: 'صلاحية المشاهدة فقط: تقدر تشوف كل حاجة لكن مش تقدر تضيف أو تعدّل.', space_created: 'اتعملت المساحة',
    email_hint: 'تقدر تعدّل إيميلك، وهو اللي بتدخل بيه.', member_added: 'اتضاف العضو', user_not_found: 'مفيش مستخدم بالإيميل ده',
    already_member: 'العضو ده موجود بالفعل', email_taken: 'الإيميل ده مستخدم بالفعل',
    nav_import: 'استيراد', import_title: 'استيراد كشف حساب الراجحي', import_hint: 'من تطبيق الراجحي: مستنداتي ← طلب مستند جديد ← كشف حساب، ونزّل الـPDF. الملف بيتقرأ في المتصفح وبيتبعت لنا الحركات بس، والملف الأصلي مش بيترفع ولا بيتخزن.',
    import_account: 'الحساب', import_file: 'ملف الكشف', import_parse: 'اقرأ الكشف', import_working: 'بقرأ الكشف…', import_pick_file: 'اختار ملف PDF الأول',
    import_too_big: 'الملف كبير (الحد ٨ ميجا)', import_no_rows: 'مش لاقي حركات في الملف', import_failed: 'مش قدرت أقرأ الملف، تأكد إنه PDF من الراجحي',
    import_review_title: 'مراجعة قبل الحفظ', import_ok: 'جاهز', import_dup: 'مكرر', import_review: 'راجعها', import_kind: 'النوع',
    import_commit: 'حفظ الحركات', import_done: 'اتحفظت', import_none_selected: 'مفيش حركات مختارة', import_same_file: 'الكشف ده اترفع قبل كده — الحركات المكررة مش هتتحفظ تاني.',
    import_history: 'الكشوف المستوردة',
    bridge_title: 'جسر رسائل البنك', bridge_hint: 'التطبيق الجانبي على الأندرويد بيقرأ رسائل الراجحي ويبعتها هنا بتوكن خاص بالجهاز. الرسائل اللي مش مفهومة بتتحول لقائمة مراجعة بدل ما تتسجل غلط.',
    device_name: 'اسم الجهاز', device_name_ph: 'مثلاً: موبايل سيد', new_token: 'توليد توكن', token_once: 'التوكن ده بيظهر مرة واحدة — انسخه على الموبايل',
    sms_inbox: 'رسائل البنك', sms_posted: 'اتسجلت', sms_review: 'محتاجة مراجعة', no_devices: 'مفيش أجهزة متصلة', never: 'لسه ما اتصلش', revoke: 'إلغاء',
    apk_title: 'تطبيق الأندرويد', apk_hint: 'التطبيق ده بيقرأ رسائل الراجحي على موبايلك ويبعتها للموقع تلقائي. مش بيطلب أي بيانات دخول للبنك.',
    apk_download: 'تحميل التطبيق (APK)', apk_step1: '١. نزّل الملف من الزرار، ولو المتصفح حذّرك اسمح بالتثبيت من مصدر غير معروف.',
    apk_step2: '٢. افتح التطبيق، والصق رابط الموقع والتوكن اللي عملته فوق.', apk_step3: '٣. اسمح بقراءة الرسائل واضغط حفظ — وبعدها كل رسالة راجحي بتوصل هنا لوحدها.',
    apk_note: 'التطبيق بيفلتر ويحلل الرسالة على الموبايل، ومش بيبعت للسيرفر غير المبلغ والنوع والتاجر وآخر ٤ أرقام والوقت. رسائل التحقق والرسائل الترويجية بتتجاهل على الجهاز. نسخة debug: لو قفل أول مرة، ابعتلي وصف اللي حصل.',
    apk_ready_badge: 'جاهز', apk_hold_badge: 'قيد المراجعة', apk_hold: 'تحميل التطبيق متوقف مؤقتًا لحد ما نخلّص مراجعة الخصوصية: الفلترة والتحليل هيحصلوا على الموبايل نفسه، والسيرفر مش هيستقبل أي نص رسالة — حقول الحركة بس (مبلغ، نوع، تاجر، آخر ٤ أرقام، وقت). رسائل التحقق (OTP) والرسائل الترويجية هتتجاهل على الجهاز ومش هتتبعت خالص.',
  },
  en: {
    brand_sub: 'Your personal finance system',
    auth_headline: 'All your money in one place, clear at a glance.',
    auth_sub: 'Accounts and wallets, income and expenses, transfers between your accounts, and reports that show where your money goes.',
    point1: 'Double-entry ledger: every riyal counted twice, balances never drift.',
    point2: 'Arabic and English, works on mobile.',
    point3: 'Your data lives in a permanent database, shared with no one.',
    login_title: 'Sign in',
    login_sub: 'Use your email and password.',
    signup_title: 'Create your account',
    signup_sub: 'One minute and you are in.',
    email: 'Email', password: 'Password', name: 'Name',
    login_btn: 'Sign in', signup_btn: 'Create account',
    no_account: 'No account yet?', have_account: 'Already registered?', create_one: 'Create one',
    nav_dashboard: 'Dashboard', nav_transactions: 'Transactions', nav_accounts: 'Accounts',
    nav_categories: 'Categories', nav_reports: 'Reports', nav_settings: 'Settings',
    add_tx: 'Add transaction',
    total_balance: 'Total balance', this_month: 'This month',
    income: 'Income', expense: 'Expense', net: 'Net',
    recent: 'Recent activity', view_all: 'View all', no_data: 'Nothing here yet',
    six_months: 'Last 6 months',
    type_income: 'Income', type_expense: 'Expense', type_transfer: 'Transfer', type_opening: 'Opening',
    search: 'Search', all_types: 'All types', all_accounts: 'All accounts',
    account: 'Account', category: 'Category', amount: 'Amount', date: 'Date',
    description: 'Description', note: 'Note', save: 'Save', cancel: 'Cancel', delete: 'Delete',
    from_account: 'From account', to_account: 'To account',
    add_account: 'Add account', account_name: 'Account name', opening_balance: 'Opening balance',
    add_category: 'Add category', category_name_ar: 'Arabic name', category_name_en: 'English name',
    export_csv: 'Export CSV', monthly_report: 'Monthly report', by_category: 'By category',
    settings: 'Settings', language: 'Language', currency: 'Currency', change_password: 'Change password',
    current_password: 'Current password', new_password: 'New password', logout: 'Sign out',
    saved: 'Saved', error: 'Something went wrong', reversed: 'Reversed', reverse: 'Reverse entry',
    reverse_hint: 'Posted entries are never edited or deleted. Correct by reversing the entry, then add the right one.',
    confirm_reverse: 'Reverse this entry? The balance goes back to what it was.',
    entry_detail: 'Entry details', lines: 'Ledger lines', no_accounts: 'Add an account first',
    wallet: 'Wallet', cash: 'Cash', bank: 'Bank', savings: 'Savings', other: 'Other',
    month: 'Month', from: 'From', to: 'To', filters: 'Filters',
    income_this_month: 'Income this month', expense_this_month: 'Expense this month',
    balance_short: 'Balance', empty_tx: 'Start by adding your first income or expense.',
    empty_accounts: 'Add a new account or wallet.', share: 'Share',
    last_12: 'Last 12 months', custom: 'Custom', apply: 'Apply',
    confirm_delete_cat: 'Delete this category? Past entries keep their history.',
    password_changed: 'Updated', need_login: 'Please sign in again', saved_ok: 'Done',
    amount_hint: 'e.g. 1250.50', transfer_note: 'A transfer is neither income nor expense: it moves money between your accounts.',
    nav_planning: 'Planning', tab_budgets: 'Budgets', tab_debts: 'Debts', tab_goals: 'Savings goals', tab_subs: 'Subscriptions',
    add_budget: 'Add budget', budget_of: 'Budget', spent_of: 'of', add_debt: 'Add debt', debt_owe: 'I owe', debt_owed: 'Owed to me',
    party: 'Party', installments_count: 'Installments', pay_installment: 'Pay installment', remaining: 'Remaining', next_due: 'Next due',
    add_goal: 'Add goal', target_amount: 'Target amount', contribute: 'Contribute', goal_saved: 'Saved',
    add_sub: 'Add subscription', cycle: 'Cycle', weekly: 'Weekly', monthly: 'Monthly', quarterly: 'Quarterly', yearly: 'Yearly',
    pay_now: 'Pay now', alerts: 'Alerts', budget_over: 'Over budget', budget_near: 'Near budget limit',
    installment_due: 'Installment due', sub_due: 'Subscription due', goal_reached: 'Goal reached', paid: 'Paid',
    confirm_del: 'Delete this?', no_budgets: 'No budgets yet', no_debts: 'No debts recorded', no_goals: 'No goals yet', no_subs: 'No subscriptions',
    active: 'Active', paused: 'Paused',
    entries: 'entries', of: 'of', page: 'Page', next: 'Next', prev: 'Prev',
    net_worth: 'Net worth', assets: 'Assets', liabilities: 'Liabilities', receivables: 'Owed to you',
    savings_rate: 'Savings rate', avg_income: 'Avg income', avg_expense: 'Avg expense', cash_flow: 'Cash flow',
    export_backup: 'Full backup', export_accounts: 'Export accounts', export_planning: 'Export planning',
    nw_hint: 'Your balances + what you are owed - what you owe', no_flow: 'Not enough activity yet',
    best_month: 'Best month', worst_month: 'Toughest month', cumulative: 'Cumulative',
    spaces: 'Spaces', space_personal: 'Personal', space_family: 'Family', space_business: 'Business',
    create_space: 'New space', space_name: 'Space name', members: 'Members', add_member: 'Add member',
    member_email: 'Member email', role: 'Role', role_owner: 'Owner', role_admin: 'Admin', role_member: 'Member', role_viewer: 'View only',
    switch_space: 'Switch', active_space: 'Current space', leave_space: 'Leave space', remove_member: 'Remove',
    viewer_note: 'View-only access: you can see everything, but cannot add or change anything.', space_created: 'Space created',
    email_hint: 'You can change your email; you sign in with it.', member_added: 'Member added', user_not_found: 'No user with that email',
    already_member: 'That person is already a member', email_taken: 'That email is already in use',
    nav_import: 'Import', import_title: 'Import a Rajhi statement', import_hint: 'In the Rajhi app: Documents > Request new document > Account statement, then download the PDF. The file is read in your browser; only the transactions are sent, and the original file is never uploaded or stored.',
    import_account: 'Account', import_file: 'Statement file', import_parse: 'Read statement', import_working: 'Reading the statement…', import_pick_file: 'Choose a PDF first',
    import_too_big: 'File is too large (8 MB limit)', import_no_rows: 'No transactions found in the file', import_failed: 'Could not read that file - make sure it is a Rajhi PDF',
    import_review_title: 'Review before saving', import_ok: 'Ready', import_dup: 'Duplicate', import_review: 'Review', import_kind: 'Type',
    import_commit: 'Save transactions', import_done: 'Saved', import_none_selected: 'No transactions selected', import_same_file: 'This statement was imported before - duplicate rows will not be saved again.',
    import_history: 'Imported statements',
    bridge_title: 'Bank SMS bridge', bridge_hint: 'The Android companion app reads Rajhi messages and sends them here with a device token. Messages it cannot understand go to a review list instead of being recorded wrong.',
    device_name: 'Device name', device_name_ph: 'e.g. Sayed phone', new_token: 'Generate token', token_once: 'This token is shown once - copy it to the phone',
    sms_inbox: 'Bank messages', sms_posted: 'Recorded', sms_review: 'Needs review', no_devices: 'No devices connected yet', never: 'never', revoke: 'Revoke',
    apk_title: 'Android app', apk_hint: 'This app reads Rajhi messages on your phone and sends them here automatically. It never asks for bank login details.',
    apk_download: 'Download the app (APK)', apk_step1: '1. Download the file, and allow install from unknown sources if the browser warns you.',
    apk_step2: '2. Open the app, paste the site URL and the token you generated above.', apk_step3: '3. Allow SMS access and tap save - every Rajhi message then arrives here on its own.',
    apk_note: 'The app filters and parses on the phone and sends only amount, kind, merchant, last 4 digits and time. Verification codes and promotions are dropped on the device. Debug build: if it crashes on first launch, tell me what you saw.',
    apk_ready_badge: 'Ready', apk_hold_badge: 'Under review', apk_hold: 'The app download is paused while we finish the privacy fix: parsing and filtering move onto the phone, and the server will only receive transaction fields (amount, kind, merchant, last 4 digits, time). Verification codes and promotional messages are dropped on the device and never sent.',
  },
};

const ICONS = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/>',
  wallet: '<path d="M3 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M16 12h3"/>',
  tag: '<path d="M20 12.5 12.5 20a2 2 0 0 1-2.8 0l-5.7-5.7a2 2 0 0 1-.6-1.4V5a2 2 0 0 1 2-2h7.9a2 2 0 0 1 1.4.6l5.3 5.3a2 2 0 0 1 0 2.8z"/><circle cx="8" cy="8" r="1.2"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  cog: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18 15 15 0 0 1 0-18"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  trash: '<path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13"/>',
  edit: '<path d="M4 20h4l10-10-4-4L4 16z"/><path d="M14 6l4 4"/>',
  download: '<path d="M12 3v12M7 11l5 5 5-5M4 21h16"/>',
  arrow_in: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  arrow_out: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  swap: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
  check: '<path d="M4 12l5 5L20 6"/>',
  dots: '<circle cx="6" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18" cy="12" r="1.4"/>',
  utensils: '<path d="M6 3v8a2 2 0 0 0 4 0V3M8 11v10M16 3c-1.5 1.5-2 3.5-2 5.5S15 12 16 12s2-1.5 2-3.5S17.5 4.5 16 3zM16 12v9"/>',
  car: '<path d="M5 16h14M6 16l1.5-5h9L18 16M7 16v3M17 16v3"/><circle cx="8" cy="16" r="1"/>',
  home: '<path d="M4 11l8-7 8 7v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/>',
  bolt: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
  heart: '<path d="M12 20s-7-4.4-7-9a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 4.6-7 9-7 9z"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h12v18H6a2 2 0 0 1-2-2z"/><path d="M8 3v18"/>',
  bag: '<path d="M6 8h12l-1 12H7z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  play: '<circle cx="12" cy="12" r="9"/><path d="M10 8l6 4-6 4z"/>',
  phone: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
  gift: '<rect x="4" y="9" width="16" height="12" rx="1"/><path d="M4 13h16M12 9v12M12 9S9 3 6.5 5.5 12 9 12 9zM12 9s3-6 5.5-3.5S12 9 12 9z"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 12h18"/>',
};

const S = {
  user: null, lang: 'ar', currency: 'SAR', route: 'dashboard',
  accounts: [], categories: [], summary: null, entries: [], entryTotal: 0,
  filters: { type: '', account_id: '', q: '', from: '', to: '', limit: 30, offset: 0 },
  reportRange: { months: 12 },
};

const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
const t = (k) => (I18N[S.lang] && I18N[S.lang][k]) || I18N.ar[k] || k;
const esc = (s) => String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function fmt(minor, opts) {
  const dec = S.currency === 'KWD' || S.currency === 'BHD' || S.currency === 'OMR' || S.currency === 'JOD' ? 3 : 2;
  const n = Number(minor || 0) / Math.pow(10, dec);
  const s = n.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  if (opts && opts.bare) return s;
  return s + ' ' + S.currency;
}

function icon(name) {
  const body = ICONS[name] || ICONS.dots;
  return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + body + '</svg>';
}

function hydrateIcons(root) {
  $$('[data-icon]', root || document).forEach((n) => { n.innerHTML = icon(n.dataset.icon); });
}

async function api(path, opts) {
  const o = Object.assign({ headers: {} }, opts || {});
  o.headers = Object.assign({ 'Content-Type': 'application/json' }, o.headers || {});
  if (o.body && typeof o.body !== 'string') o.body = JSON.stringify(o.body);
  const res = await fetch(path, o);
  let data = null;
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) data = await res.json().catch(() => null);
  if (!res.ok) {
    const code = (data && data.error) || 'http_' + res.status;
    const err = new Error(code);
    err.code = code;
    err.status = res.status;
    throw err;
  }
  return data;
}

let toastTimer = null;
function toast(msg, kind) {
  const el = $('#toast');
  el.textContent = msg;
  el.className = 'toast show' + (kind === 'err' ? ' err' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.className = 'toast'; }, 2600);
}

function applyLang(lang) {
  S.lang = lang === 'en' ? 'en' : 'ar';
  document.documentElement.lang = S.lang;
  document.documentElement.dir = S.lang === 'ar' ? 'rtl' : 'ltr';
  try { localStorage.setItem('fin_lang', S.lang); } catch (e) {}
  $$('[data-i18n]').forEach((n) => { n.textContent = t(n.dataset.i18n); });
  $$('.lang-switch button').forEach((b) => b.classList.toggle('on', b.dataset.lang === S.lang));
  if (S.user) {
    $('#userName').textContent = S.user.name;
    $('#userEmail').textContent = S.user.email;
    $('#avatar').textContent = (S.user.name || 'M').trim().charAt(0).toUpperCase();
  }
}

function monthKey(d) {
  const x = d || new Date();
  return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0');
}

function monthLabel(key) {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString(S.lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US', { month: 'long', year: 'numeric' });
}

function dateLabel(iso) {
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString(S.lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric' });
}

function newKey() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return 'k' + Date.now() + Math.random().toString(16).slice(2);
}

/* ---------------- auth ---------------- */
function authMsg(id, msg) {
  const el = $('#' + id);
  if (el) el.textContent = msg || '';
}

function bindAuth() {
  $$('#authLang button').forEach((b) => b.addEventListener('click', () => {
    applyLang(b.dataset.lang);
    const form = $('#loginForm');
    if (form) form.querySelectorAll('[data-i18n]').forEach((n) => { n.textContent = t(n.dataset.i18n); });
  }));
  $$('[data-goto]').forEach((b) => b.addEventListener('click', () => {
    const go = b.dataset.goto;
    $('#loginForm').classList.toggle('hidden', go !== 'login');
    $('#signupForm').classList.toggle('hidden', go !== 'signup');
    authMsg('loginMsg', ''); authMsg('signupMsg', '');
  }));
  $('#loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    const btn = f.querySelector('button[type=submit]');
    btn.disabled = true;
    authMsg('loginMsg', '');
    try {
      const out = await api('/api/auth/login', { method: 'POST', body: { email: f.email.value, password: f.password.value } });
      S.user = out.user;
      enterApp();
    } catch (err) {
      authMsg('loginMsg', err.code === 'invalid_credentials' ? (S.lang === 'ar' ? 'الإيميل أو كلمة السر غلط' : 'Wrong email or password') : t('error'));
    } finally { btn.disabled = false; }
  });
  $('#signupForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    const btn = f.querySelector('button[type=submit]');
    btn.disabled = true;
    authMsg('signupMsg', '');
    try {
      const out = await api('/api/auth/signup', { method: 'POST', body: { name: f.name.value, email: f.email.value, password: f.password.value, lang: S.lang } });
      S.user = out.user;
      enterApp();
    } catch (err) {
      const map = {
        email_taken: S.lang === 'ar' ? 'الإيميل ده متسجل قبل كده' : 'This email is already registered',
        password_short: S.lang === 'ar' ? 'كلمة السر ٨ حروف على الأقل' : 'Password needs 8+ characters',
        email_invalid: S.lang === 'ar' ? 'الإيميل مش صحيح' : 'Email looks invalid',
        name_required: S.lang === 'ar' ? 'اكتب اسمك' : 'Enter your name',
      };
      authMsg('signupMsg', map[err.code] || t('error'));
    } finally { btn.disabled = false; }
  });
}

/* ---------------- boot / routing ---------------- */
async function boot() {
  let lang = 'ar';
  try { lang = localStorage.getItem('fin_lang') || 'ar'; } catch (e) {}
  applyLang(lang);
  bindAuth();
  hydrateIcons(document);
  try {
    const out = await api('/api/me');
    S.user = out.user;
    enterApp();
  } catch (e) {
    $('#boot').classList.add('hidden');
    $('#auth').classList.remove('hidden');
  }
}

async function enterApp() {
  applyLang(S.user.lang || S.lang);
  $('#auth').classList.add('hidden');
  $('#boot').classList.add('hidden');
  $('#app').classList.remove('hidden');
  hydrateIcons(document);
  await loadAll();
  navigate(location.hash.replace('#/', '') || 'dashboard');
}

async function loadAll() {
  const [acc, cat] = await Promise.all([api('/api/accounts'), api('/api/categories')]);
  S.accounts = acc.accounts || [];
  S.categories = cat.categories || [];
}

const TITLES = {
  dashboard: ['nav_dashboard', 'this_month'],
  planning: ['nav_planning', ''],
  import: ['nav_import', ''],
  transactions: ['nav_transactions', ''],
  accounts: ['nav_accounts', ''],
  categories: ['nav_categories', ''],
  reports: ['nav_reports', ''],
  settings: ['nav_settings', ''],
};

async function navigate(route) {
  if (!TITLES[route]) route = 'dashboard';
  S.route = route;
  try { history.replaceState(null, '', '#/' + route); } catch (e) {}
  $$('#nav button, #tabbar button[data-route]').forEach((b) => b.classList.toggle('on', b.dataset.route === route));
  const [titleKey, subKey] = TITLES[route];
  $('#viewTitle').textContent = t(titleKey);
  $('#viewSub').textContent = subKey ? monthLabel(monthKey()) : '';
  $('#addBtn').classList.toggle('hidden', route === 'settings');
  const view = $('#view');
  view.innerHTML = '<div class="loading">' + (S.lang === 'ar' ? 'لحظة…' : 'Loading…') + '</div>';
  try {
    if (route === 'dashboard') await renderDashboard(view);
    if (route === 'transactions') await renderTransactions(view);
    if (route === 'accounts') await renderAccounts(view);
    if (route === 'categories') await renderCategories(view);
    if (route === 'planning') await renderPlanning(view);
    if (route === 'import') await renderImport(view);
    if (route === 'reports') await renderReports(view);
    if (route === 'settings') await renderSettings(view);
  } catch (err) {
    view.innerHTML = '<div class="card card-pad">' + esc(t('error')) + '</div>';
  }
}

function catName(c) {
  if (!c) return t('category');
  return S.lang === 'ar' ? (c.name_ar || c.name_en) : (c.name_en || c.name_ar);
}

function typeIcon(type) {
  return type === 'income' ? 'arrow_in' : type === 'expense' ? 'arrow_out' : type === 'transfer' ? 'swap' : 'wallet';
}

function entryRow(e) {
  const neg = typeof e.signed === 'number' ? e.signed < 0 : e.type === 'expense';
  const sign = e.type === 'transfer' ? '' : (neg ? '−' : '+');
  const cls = e.type === 'transfer' ? 'mut' : (neg ? 'neg' : 'pos');
  const dot = e.category && e.category.color ? e.category.color : (e.type === 'income' ? 'var(--pos)' : e.type === 'expense' ? 'var(--neg)' : 'var(--mut)');
  const title = e.description || (e.type === 'transfer' ? t('type_transfer') : catName(e.category));
  const sub = [catName(e.category), e.type === 'transfer' ? (e.account + ' → ' + e.counter_account) : e.account].filter(Boolean).join(' · ');
  return '<button class="row" data-entry="' + e.id + '">' +
    '<span class="row-dot" style="background:' + dot + '"></span>' +
    '<span class="row-main"><b>' + esc(title) + '</b><i>' + esc(sub) + '</i></span>' +
    '<span class="row-amt ' + cls + ' num" dir="ltr">' + sign + fmt(e.total) + (e.is_reversal ? ' <i class="rev-tag">↺</i>' : '') + '</span>' +
    '</button>';
}

/* ---------------- dashboard ---------------- */
async function renderDashboard(view) {
  const mk = monthKey();
  const [sum, list, monthly] = await Promise.all([
    api('/api/summary?month=' + mk),
    api('/api/entries?limit=6'),
    api('/api/reports/monthly?months=6'),
  ]);
  S.summary = sum;
  const months = monthly.months || [];
  const max = Math.max(1, ...months.map((m) => Math.max(m.income, m.expense)));
  const bars = months.map((m) => {
    const hi = Math.round((m.income / max) * 100);
    const he = Math.round((m.expense / max) * 100);
    const lbl = monthLabel(m.month).split(' ')[0];
    return '<div class="bar-col"><div class="bars"><span class="bar in" style="height:' + hi + '%"></span><span class="bar ex" style="height:' + he + '%"></span></div><i>' + esc(lbl) + '</i></div>';
  }).join('');
  const recent = (list.entries || []).map(entryRow).join('') || '<div class="empty">' + esc(t('no_data')) + '</div>';

  view.innerHTML =
    '<div id="alertsHost"></div>' +
    '<div class="grid hero-grid">' +
      '<div class="card balance-card">' +
        '<div class="bc-top"><span>' + esc(t('total_balance')) + '</span><span class="pill">' + esc(monthLabel(mk)) + '</span></div>' +
        '<div class="bc-value num">' + fmt(sum.total_balance) + '</div>' +
        '<div class="bc-foot"><span>' + esc(t('net')) + ': <b class="' + (sum.net >= 0 ? 'pos' : 'neg') + '">' + fmt(sum.net) + '</b></span>' +
        '<span>' + sum.entry_count + ' ' + esc(t('entries')) + '</span></div>' +
      '</div>' +
      '<div class="stat-col">' +
        '<div class="card stat"><span class="stat-ic in">' + icon('arrow_in') + '</span><div><i>' + esc(t('income_this_month')) + '</i><b class="num pos">' + fmt(sum.income) + '</b></div></div>' +
        '<div class="card stat"><span class="stat-ic ex">' + icon('arrow_out') + '</span><div><i>' + esc(t('expense_this_month')) + '</i><b class="num neg">' + fmt(sum.expense) + '</b></div></div>' +
      '</div>' +
    '</div>' +
    '<div class="grid two">' +
      '<div class="card card-pad"><div class="card-head"><h3>' + esc(t('recent')) + '</h3><button class="link" id="goAll">' + esc(t('view_all')) + '</button></div><div class="rows">' + recent + '</div></div>' +
      '<div class="card card-pad"><div class="card-head"><h3>' + esc(t('six_months')) + '</h3></div><div class="chart">' + bars + '</div>' +
      '<div class="legend"><span><i class="lg in"></i>' + esc(t('income')) + '</span><span><i class="lg ex"></i>' + esc(t('expense')) + '</span></div></div>' +
    '</div>';
  renderAlerts($('#alertsHost'));
  const goAll = $('#goAll');
  if (goAll) goAll.addEventListener('click', () => navigate('transactions'));
  view.querySelectorAll('[data-entry]').forEach((b) => b.addEventListener('click', () => openEntry(b.dataset.entry)));
}

/* ---------------- transactions ---------------- */
async function renderTransactions(view) {
  const f = S.filters;
  const params = new URLSearchParams();
  if (f.type) params.set('type', f.type);
  if (f.account_id) params.set('account_id', f.account_id);
  if (f.q) params.set('q', f.q);
  if (f.from) params.set('from', f.from);
  if (f.to) params.set('to', f.to);
  params.set('limit', String(f.limit));
  params.set('offset', String(f.offset));
  const out = await api('/api/entries?' + params.toString());
  S.entries = out.entries || [];
  S.entryTotal = out.total || 0;

  const accOpts = ['<option value="">' + esc(t('all_accounts')) + '</option>'].concat(
    S.accounts.map((a) => '<option value="' + a.id + '"' + (f.account_id === a.id ? ' selected' : '') + '>' + esc(a.name) + '</option>')
  ).join('');
  const typeOpts = [['', t('all_types')], ['income', t('type_income')], ['expense', t('type_expense')], ['transfer', t('type_transfer')]]
    .map(([v, l]) => '<option value="' + v + '"' + (f.type === v ? ' selected' : '') + '>' + esc(l) + '</option>').join('');

  const rows = S.entries.map(entryRow).join('');
  const pages = Math.max(1, Math.ceil(S.entryTotal / f.limit));
  const page = Math.floor(f.offset / f.limit) + 1;

  view.innerHTML =
    '<div class="card filters">' +
      '<div class="fi"><input id="fq" type="search" placeholder="' + esc(t('search')) + '" value="' + esc(f.q) + '"></div>' +
      '<select id="ftype">' + typeOpts + '</select>' +
      '<select id="facc">' + accOpts + '</select>' +
      '<input id="ffrom" type="date" value="' + esc(f.from) + '">' +
      '<input id="fto" type="date" value="' + esc(f.to) + '">' +
      '<button class="btn btn-ghost btn-sm" id="fclear">' + esc(t('cancel')) + '</button>' +
      '<button class="btn btn-ghost btn-sm" id="fexport">' + icon('download') + '<span>' + esc(t('export_csv')) + '</span></button>' +
    '</div>' +
    '<div class="card card-pad list-card">' +
      (rows ? '<div class="rows">' + rows + '</div>' :
        '<div class="empty">' + esc(t('empty_tx')) + '</div>') +
      (S.entryTotal > f.limit ? '<div class="pager"><button class="btn btn-ghost btn-sm" id="prev"' + (page <= 1 ? ' disabled' : '') + '>' + esc(t('prev')) + '</button>' +
        '<span class="muted">' + page + ' ' + esc(t('of')) + ' ' + pages + '</span>' +
        '<button class="btn btn-ghost btn-sm" id="next"' + (page >= pages ? ' disabled' : '') + '>' + esc(t('next')) + '</button></div>' : '') +
    '</div>';

  const apply = () => { f.offset = 0; navigate('transactions'); };
  $('#ftype').addEventListener('change', (e) => { f.type = e.target.value; apply(); });
  $('#facc').addEventListener('change', (e) => { f.account_id = e.target.value; apply(); });
  $('#ffrom').addEventListener('change', (e) => { f.from = e.target.value; apply(); });
  $('#fto').addEventListener('change', (e) => { f.to = e.target.value; apply(); });
  let deb = null;
  $('#fq').addEventListener('input', (e) => {
    clearTimeout(deb);
    const v = e.target.value;
    deb = setTimeout(() => { f.q = v; apply(); }, 350);
  });
  $('#fclear').addEventListener('click', () => { S.filters = { type: '', account_id: '', q: '', from: '', to: '', limit: 30, offset: 0 }; navigate('transactions'); });
  $('#fexport').addEventListener('click', () => {
    const p = new URLSearchParams();
    if (f.from) p.set('from', f.from);
    if (f.to) p.set('to', f.to);
    window.location.href = '/api/export.csv?' + p.toString();
  });
  if ($('#prev')) $('#prev').addEventListener('click', () => { f.offset = Math.max(0, f.offset - f.limit); navigate('transactions'); });
  if ($('#next')) $('#next').addEventListener('click', () => { f.offset += f.limit; navigate('transactions'); });
  view.querySelectorAll('[data-entry]').forEach((b) => b.addEventListener('click', () => openEntry(b.dataset.entry)));
}

/* ---------------- sheet ---------------- */
function openSheet(html) {
  $('#sheetCard').innerHTML = html;
  $('#sheet').classList.remove('hidden');
  hydrateIcons($('#sheetCard'));
}
function closeSheet() {
  $('#sheet').classList.add('hidden');
  $('#sheetCard').innerHTML = '';
}

/* ---------------- accounts ---------------- */
async function renderAccounts(view) {
  const accs = S.accounts;
  const cards = accs.map((a) => {
    const label = t(a.type === 'cash' ? 'cash' : a.type === 'bank' ? 'bank' : a.type === 'savings' ? 'savings' : a.type === 'wallet' ? 'wallet' : 'other');
    return '<div class="card acct">' +
      '<div class="acct-top"><span class="acct-badge">' + icon('wallet') + '</span><span class="pill sm">' + esc(label) + '</span></div>' +
      '<b class="acct-name">' + esc(a.name) + '</b>' +
      '<div class="acct-bal num">' + fmt(a.balance) + '</div>' +
      '<div class="acct-actions"><button class="btn btn-ghost btn-sm" data-edit-acc="' + a.id + '">' + esc(t('edit') || 'Edit') + '</button>' +
      '<button class="btn btn-danger btn-sm" data-arch-acc="' + a.id + '">' + esc(t('delete')) + '</button></div>' +
      '</div>';
  }).join('');
  view.innerHTML = '<div class="grid acc-grid">' + (cards || '<div class="empty">' + esc(t('empty_accounts')) + '</div>') +
    '<button class="card add-card" id="addAcc">' + icon('plus') + '<span>' + esc(t('add_account')) + '</span></button></div>';

  $('#addAcc').addEventListener('click', () => accountForm());
  view.querySelectorAll('[data-edit-acc]').forEach((b) => b.addEventListener('click', () => {
    const a = S.accounts.find((x) => x.id === b.dataset.editAcc);
    accountForm(a);
  }));
  view.querySelectorAll('[data-arch-acc]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm(S.lang === 'ar' ? 'نحذف/نأرشف الحساب ده؟' : 'Archive this account?')) return;
    try { await api('/api/accounts/' + b.dataset.archAcc, { method: 'DELETE' }); await loadAll(); navigate('accounts'); }
    catch (err) { toast(err.code === 'account_not_empty' ? (S.lang === 'ar' ? 'الحساب فيه رصيد، حوّل الرصيد الأول' : 'Account has a balance; transfer it out first') : t('error'), 'err'); }
  }));
}

function accountForm(a) {
  const editing = !!a;
  openSheet('<form class="sheet-form" id="accForm">' +
    '<div class="sheet-head"><h3>' + esc(editing ? (t('edit') || 'Edit') : t('add_account')) + '</h3><button type="button" class="icon-btn" data-x>' + icon('close') + '</button></div>' +
    '<label><span>' + esc(t('account_name')) + '</span><input name="name" required maxlength="60" value="' + esc(a ? a.name : '') + '"></label>' +
    '<label><span>' + esc(t('other')) + '</span><select name="type">' +
      ['cash', 'bank', 'wallet', 'savings', 'other'].map((k) => '<option value="' + k + '"' + (a && a.type === k ? ' selected' : '') + '>' + esc(t(k)) + '</option>').join('') +
    '</select></label>' +
    (editing ? '' : '<label><span>' + esc(t('opening_balance')) + '</span><input name="opening" inputmode="decimal" placeholder="' + esc(t('amount_hint')) + '"></label>') +
    '<div class="sheet-actions"><button type="button" class="btn btn-ghost" data-x>' + esc(t('cancel')) + '</button><button class="btn btn-gold" type="submit">' + esc(t('save')) + '</button></div>' +
    '</form>');
  $$('[data-x]').forEach((b) => b.addEventListener('click', closeSheet));
  $('#accForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    const btn = f.querySelector('button[type=submit]');
    btn.disabled = true;
    try {
      const payload = { name: f.name.value, type: f.type.value };
      if (!editing) payload.opening = f.opening.value || '0';
      const key = newKey();
      await api(editing ? '/api/accounts/' + a.id : '/api/accounts', {
        method: editing ? 'PATCH' : 'POST', body: payload, headers: { 'Idempotency-Key': key },
      });
      closeSheet(); await loadAll(); navigate(S.route); toast(t('saved'));
    } catch (err) { toast(t('error'), 'err'); btn.disabled = false; }
  });
}

/* ---------------- categories ---------------- */
async function renderCategories(view) {
  const groups = [['expense', t('expense')], ['income', t('income')]];
  view.innerHTML = '<div class="grid two">' + groups.map(([kind, label]) => {
    const items = S.categories.filter((c) => c.kind === kind).map((c) =>
      '<div class="cat-row"><span class="row-dot" style="background:' + esc(c.color || '#8C8F98') + '"></span>' +
      '<span class="cat-name">' + esc(catName(c)) + '</span>' +
      '<button class="icon-btn sm" data-edit-cat="' + c.id + '">' + icon('edit') + '</button>' +
      '<button class="icon-btn sm danger" data-del-cat="' + c.id + '">' + icon('trash') + '</button></div>').join('');
    return '<div class="card card-pad"><div class="card-head"><h3>' + esc(label) + '</h3>' +
      '<button class="btn btn-ghost btn-sm" data-add-cat="' + kind + '">' + icon('plus') + '<span>' + esc(t('add_category')) + '</span></button></div>' +
      '<div class="cat-list">' + (items || '<div class="empty">' + esc(t('no_data')) + '</div>') + '</div></div>';
  }).join('') + '</div>';

  view.querySelectorAll('[data-add-cat]').forEach((b) => b.addEventListener('click', () => categoryForm(null, b.dataset.addCat)));
  view.querySelectorAll('[data-edit-cat]').forEach((b) => b.addEventListener('click', () => {
    const c = S.categories.find((x) => x.id === b.dataset.editCat);
    categoryForm(c, c.kind);
  }));
  view.querySelectorAll('[data-del-cat]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm(t('confirm_delete_cat'))) return;
    try { await api('/api/categories/' + b.dataset.delCat, { method: 'DELETE' }); await loadAll(); navigate('categories'); }
    catch (e) { toast(t('error'), 'err'); }
  }));
}

function categoryForm(c, kind) {
  openSheet('<form class="sheet-form" id="catForm">' +
    '<div class="sheet-head"><h3>' + esc(c ? (t('edit') || 'Edit') : t('add_category')) + ' — ' + esc(kind === 'income' ? t('income') : t('expense')) + '</h3>' +
    '<button type="button" class="icon-btn" data-x>' + icon('close') + '</button></div>' +
    '<label><span>' + esc(t('category_name_ar')) + '</span><input name="name_ar" required maxlength="40" value="' + esc(c ? c.name_ar : '') + '"></label>' +
    '<label><span>' + esc(t('category_name_en')) + '</span><input name="name_en" required maxlength="40" dir="ltr" value="' + esc(c ? c.name_en : '') + '"></label>' +
    '<label><span>' + esc(t('other')) + '</span><input name="color" type="color" value="' + esc(c && c.color ? c.color : '#C9A24B') + '"></label>' +
    '<div class="sheet-actions"><button type="button" class="btn btn-ghost" data-x>' + esc(t('cancel')) + '</button>' +
    '<button class="btn btn-gold" type="submit">' + esc(t('save')) + '</button></div></form>');
  $$('[data-x]').forEach((b) => b.addEventListener('click', closeSheet));
  $('#catForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    try {
      if (c) await api('/api/categories/' + c.id, { method: 'PATCH', body: { name_ar: f.name_ar.value, name_en: f.name_en.value, color: f.color.value } });
      else await api('/api/categories', { method: 'POST', body: { name_ar: f.name_ar.value, name_en: f.name_en.value, kind, color: f.color.value } });
      closeSheet(); await loadAll(); navigate('categories'); toast(t('saved'));
    } catch (err) { toast(t('error'), 'err'); }
  });
}

/* ---------------- reports ---------------- */
async function renderReports(view) {
  const months = S.reportRange.months;
  const now = new Date();
  const from = new Date(now.getFullYear(), now.getMonth() - (months - 1), 1);
  const fromIso = from.toISOString().slice(0, 10);
  const toIso = now.toISOString().slice(0, 10);
  const [monthly, cats, nw, cf] = await Promise.all([
    api('/api/reports/monthly?months=' + months),
    api('/api/reports/categories?kind=expense&from=' + fromIso + '&to=' + toIso),
    api('/api/reports/networth'),
    api('/api/reports/cashflow?months=' + months),
  ]);

  const rows = (monthly.months || []).slice().reverse().map((m) =>
    '<tr><td class="nowrap">' + esc(monthLabel(m.month)) + '</td><td class="num pos">' + fmt(m.income) + '</td><td class="num neg">' + fmt(m.expense) + '</td>' +
    '<td class="num ' + (m.net >= 0 ? 'pos' : 'neg') + '">' + fmt(m.net) + '</td><td class="num muted">' + m.count + '</td></tr>').join('');

  const maxCat = Math.max(1, ...cats.categories.map((c) => c.total));
  const catRows = cats.categories.map((c) =>
    '<div class="cat-bar"><div class="cb-top"><span>' + esc(S.lang === 'ar' ? c.name_ar : c.name_en) + '</span><b class="num">' + fmt(c.total) + '</b></div>' +
    '<div class="cb-track"><span style="width:' + Math.round((c.total / maxCat) * 100) + '%;background:' + esc(c.color) + '"></span></div>' +
    '<i class="muted">' + c.share + '% · ' + c.count + '</i></div>').join('');

  // cash flow bars
  const flow = cf.months || [];
  const maxFlow = Math.max(1, ...flow.map((m) => Math.max(m.income, m.expense)));
  const flowBars = flow.map((m) => {
    const hi = Math.round((m.income / maxFlow) * 100);
    const he = Math.round((m.expense / maxFlow) * 100);
    const lbl = monthLabel(m.month).split(' ')[0];
    return '<div class="bar-col"><div class="bars"><span class="bar in" style="height:' + hi + '%"></span><span class="bar ex" style="height:' + he + '%"></span></div><i>' + esc(lbl) + '</i></div>';
  }).join('');

  // net worth
  const accRows = (nw.accounts || []).slice(0, 6).map((a) =>
    '<div class="plan-row mini"><div class="pr-top"><span>' + esc(a.name) + '</span><b class="num">' + fmt(a.balance) + '</b></div></div>').join('');

  view.innerHTML =
    '<div class="card filters">' +
      '<div class="seg" id="rangeSeg">' +
        [3, 6, 12].map((n) => '<button data-m="' + n + '"' + (n === months ? ' class="on"' : '') + '>' + n + ' ' + (S.lang === 'ar' ? 'شهور' : 'months') + '</button>').join('') +
      '</div>' +
      '<div class="filters-actions">' +
        '<button class="btn btn-ghost btn-sm" data-export="/api/export.csv?from=' + fromIso + '&to=' + toIso + '">' + icon('download') + '<span>' + esc(t('export_csv')) + '</span></button>' +
        '<button class="btn btn-ghost btn-sm" data-export="/api/export/accounts.csv">' + icon('download') + '<span>' + esc(t('export_accounts')) + '</span></button>' +
        '<button class="btn btn-ghost btn-sm" data-export="/api/export/planning.csv">' + icon('download') + '<span>' + esc(t('export_planning')) + '</span></button>' +
        '<button class="btn btn-ghost btn-sm" data-export="/api/export/backup.json">' + icon('download') + '<span>' + esc(t('export_backup')) + '</span></button>' +
      '</div>' +
    '</div>' +
    '<div class="grid two">' +
      '<div class="card card-pad nw-card">' +
        '<div class="card-head"><h3>' + esc(t('net_worth')) + '</h3><span class="pill sm">' + esc(t('nw_hint')) + '</span></div>' +
        '<div class="bc-value num">' + fmt(nw.net_worth) + '</div>' +
        '<div class="nw-rows">' +
          '<div class="nw-row"><span>' + esc(t('assets')) + '</span><b class="num pos">' + fmt(nw.total_assets) + '</b></div>' +
          (nw.total_receivables ? '<div class="nw-row"><span>' + esc(t('receivables')) + '</span><b class="num pos">' + fmt(nw.total_receivables) + '</b></div>' : '') +
          '<div class="nw-row"><span>' + esc(t('liabilities')) + '</span><b class="num neg">' + fmt(nw.total_liabilities) + '</b></div>' +
        '</div>' +
        (accRows ? '<div class="nw-acc">' + accRows + '</div>' : '') +
      '</div>' +
      '<div class="card card-pad">' +
        '<div class="card-head"><h3>' + esc(t('cash_flow')) + '</h3><span class="pill sm">' + esc(t('savings_rate')) + ' ' + cf.savings_rate + '%</span></div>' +
        '<div class="chart">' + (flowBars || '<div class="empty">' + esc(t('no_flow')) + '</div>') + '</div>' +
        '<div class="legend"><span><i class="lg in"></i>' + esc(t('income')) + '</span><span><i class="lg ex"></i>' + esc(t('expense')) + '</span></div>' +
        '<div class="nw-rows">' +
          '<div class="nw-row"><span>' + esc(t('avg_income')) + '</span><b class="num pos">' + fmt(cf.avg_income) + '</b></div>' +
          '<div class="nw-row"><span>' + esc(t('avg_expense')) + '</span><b class="num neg">' + fmt(cf.avg_expense) + '</b></div>' +
          '<div class="nw-row"><span>' + esc(t('net')) + ' (' + months + ' ' + (S.lang === 'ar' ? 'شهور' : 'months') + ')</span><b class="num ' + (cf.total_net >= 0 ? 'pos' : 'neg') + '">' + fmt(cf.total_net) + '</b></div>' +
        '</div>' +
      '</div>' +
    '</div>' +
    '<div class="grid two">' +
      '<div class="card card-pad"><div class="card-head"><h3>' + esc(t('monthly_report')) + '</h3></div>' +
        '<div class="table-wrap"><table class="tbl"><thead><tr><th>' + esc(t('month')) + '</th><th>' + esc(t('income')) + '</th><th>' + esc(t('expense')) + '</th><th>' + esc(t('net')) + '</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div></div>' +
      '<div class="card card-pad"><div class="card-head"><h3>' + esc(t('by_category')) + '</h3><span class="pill sm">' + esc(monthLabel(monthKey())) + '</span></div>' +
        '<div class="cat-bars">' + (catRows || '<div class="empty">' + esc(t('no_data')) + '</div>') + '</div>' +
        '<div class="cat-total"><span>' + esc(t('expense')) + '</span><b class="num">' + fmt(cats.total) + '</b></div></div>' +
    '</div>';

  $$('#rangeSeg button').forEach((b) => b.addEventListener('click', () => { S.reportRange.months = Number(b.dataset.m); navigate('reports'); }));
  view.querySelectorAll('[data-export]').forEach((b) => b.addEventListener('click', () => { window.location.href = b.dataset.export; }));
}

/* ---------------- settings ---------------- */
async function renderSettings(view) {
  const u = S.user;
  const [sp, mem] = await Promise.all([
    api('/api/spaces').catch(() => ({ spaces: [], can_manage: false })),
    api('/api/members').catch(() => ({ members: [], can_manage: false })),
  ]);
  S.spaces = sp;
  const kindLabel = (k) => t('space_' + (k === 'family' ? 'family' : k === 'business' ? 'business' : 'personal'));
  const roleLabel = (r) => t('role_' + (['owner', 'admin', 'member', 'viewer'].includes(r) ? r : 'member'));
  const activeSpace = (sp.spaces || []).find((x) => x.active);
  const spaceRows = (sp.spaces || []).map((x) =>
    '<div class="plan-row mini"><div class="pr-top"><span>' + esc(x.name) + ' <i class="muted">· ' + esc(kindLabel(x.kind)) + ' · ' + esc(roleLabel(x.role)) + ' · ' + x.member_count + '</i></span>' +
    (x.active ? '<span class="pill sm">' + esc(t('active_space')) + '</span>'
      : '<button class="btn btn-ghost btn-sm" data-switch="' + x.id + '">' + esc(t('switch_space')) + '</button>') + '</div></div>').join('');
  const memberRows = (mem.members || []).map((m) =>
    '<div class="plan-row mini"><div class="pr-top"><span>' + esc(m.name) + ' <i class="muted">· ' + esc(m.email) + '</i></span>' +
    (mem.can_manage && m.role !== 'owner'
      ? '<span class="mem-actions"><select class="role-sel" data-user="' + m.user_id + '">' +
          ['admin', 'member', 'viewer'].map((r) => '<option value="' + r + '"' + (m.role === r ? ' selected' : '') + '>' + esc(roleLabel(r)) + '</option>').join('') +
        '</select><button class="icon-btn danger" data-remove="' + m.user_id + '" title="' + esc(t('remove_member')) + '">' + icon('trash') + '</button></span>'
      : '<span class="pill sm">' + esc(roleLabel(m.role)) + '</span>') + '</div></div>').join('');

  view.innerHTML =
    '<div class="grid two">' +
      '<div class="card card-pad"><div class="card-head"><h3>' + esc(t('settings')) + '</h3></div>' +
        '<form id="profileForm" class="sheet-form">' +
          '<label><span>' + esc(t('name')) + '</span><input name="name" value="' + esc(u.name) + '" maxlength="80"></label>' +
          '<label><span>' + esc(t('email')) + '</span><input name="email" value="' + esc(u.email) + '" type="email" dir="ltr" required></label>' +
          '<p class="hint">' + esc(t('email_hint')) + '</p>' +
          '<label><span>' + esc(t('currency')) + '</span><select name="currency">' +
            ['SAR', 'AED', 'EGP', 'KWD', 'QAR', 'BHD', 'OMR', 'JOD', 'USD', 'EUR', 'GBP'].map((c) => '<option' + (u.currency === c ? ' selected' : '') + '>' + c + '</option>').join('') +
          '</select></label>' +
          '<button class="btn btn-gold" type="submit">' + esc(t('save')) + '</button>' +
        '</form>' +
      '</div>' +
      '<div class="card card-pad"><div class="card-head"><h3>' + esc(t('change_password')) + '</h3></div>' +
        '<form id="passForm" class="sheet-form">' +
          '<label><span>' + esc(t('current_password')) + '</span><input name="current" type="password" required dir="ltr"></label>' +
          '<label><span>' + esc(t('new_password')) + '</span><input name="next" type="password" required minlength="8" dir="ltr"></label>' +
          '<button class="btn btn-gold" type="submit">' + esc(t('change_password')) + '</button>' +
        '</form>' +
        '<hr class="hr"><button class="btn btn-danger" id="logoutBtn">' + esc(t('logout')) + '</button>' +
      '</div>' +
    '</div>' +
    '<div class="card card-pad" id="spacesCard">' +
      '<div class="card-head"><h3>' + esc(t('spaces')) + '</h3><span class="pill sm">' + esc(kindLabel(activeSpace ? activeSpace.kind : 'personal')) + '</span></div>' +
      '<div class="nw-rows">' + (spaceRows || '') + '</div>' +
      (sp.role === 'viewer' ? '<p class="hint">' + esc(t('viewer_note')) + '</p>' : '') +
      '<form id="spaceForm" class="sheet-form row-form">' +
        '<label><span>' + esc(t('space_name')) + '</span><input name="name" maxlength="60" required></label>' +
        '<label><span>' + esc(t('create_space')) + '</span><select name="kind"><option value="family">' + esc(t('space_family')) + '</option><option value="business">' + esc(t('space_business')) + '</option></select></label>' +
        '<button class="btn btn-ghost" type="submit">' + esc(t('create_space')) + '</button>' +
      '</form>' +
      '<hr class="hr">' +
      '<div class="card-head"><h3>' + esc(t('members')) + '</h3></div>' +
      '<div class="nw-rows">' + (memberRows || '') + '</div>' +
      (mem.can_manage ? '<form id="memberForm" class="sheet-form row-form">' +
        '<label><span>' + esc(t('member_email')) + '</span><input name="email" type="email" dir="ltr" required></label>' +
        '<label><span>' + esc(t('role')) + '</span><select name="role"><option value="member">' + esc(t('role_member')) + '</option><option value="viewer">' + esc(t('role_viewer')) + '</option><option value="admin">' + esc(t('role_admin')) + '</option></select></label>' +
        '<button class="btn btn-ghost" type="submit">' + esc(t('add_member')) + '</button>' +
      '</form>' : '') +
    '</div>';

  $('#profileForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    try {
      const out = await api('/api/me', { method: 'PATCH', body: { name: f.name.value, email: f.email.value, currency: f.currency.value } });
      S.user = out.user;
      applyLang(S.user.lang);
      toast(t('saved'));
    } catch (err) { toast(err.code === 'email_taken' ? t('email_taken') : t('error'), 'err'); }
  });
  $('#passForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    try {
      await api('/api/me/password', { method: 'POST', body: { current: f.current.value, next: f.next.value } });
      toast(t('password_changed'));
      f.reset();
    } catch (err) { toast(err.code === 'password_short' ? (S.lang === 'ar' ? 'كلمة السر ٨ حروف على الأقل' : 'Password needs 8+ characters') : (S.lang === 'ar' ? 'كلمة السر الحالية غلط' : 'Current password is wrong'), 'err'); }
  });
  $('#logoutBtn').addEventListener('click', async () => {
    await api('/api/auth/logout', { method: 'POST' }).catch(() => {});
    S.user = null;
    $('#app').classList.add('hidden');
    $('#auth').classList.remove('hidden');
  });
  view.querySelectorAll('[data-switch]').forEach((b) => b.addEventListener('click', async () => {
    await api('/api/spaces/' + b.dataset.switch + '/switch', { method: 'POST' });
    await loadAll();
    navigate('dashboard');
  }));
  const sf = $('#spaceForm');
  if (sf) sf.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const out = await api('/api/spaces', { method: 'POST', body: { name: sf.name.value, kind: sf.kind.value } });
      await api('/api/spaces/' + out.id + '/switch', { method: 'POST' });
      await loadAll();
      toast(t('space_created'));
      navigate('dashboard');
    } catch (err) { toast(t('error'), 'err'); }
  });
  const mf = $('#memberForm');
  if (mf) mf.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/api/members', { method: 'POST', body: { email: mf.email.value, role: mf.role.value } });
      toast(t('member_added'));
      navigate('settings');
    } catch (err) {
      const msg = err.code === 'user_not_found' ? t('user_not_found') : err.code === 'already_member' ? t('already_member') : t('error');
      toast(msg, 'err');
    }
  });
  view.querySelectorAll('.role-sel').forEach((sel) => sel.addEventListener('change', async () => {
    try { await api('/api/members/' + sel.dataset.user, { method: 'PATCH', body: { role: sel.value } }); toast(t('saved')); }
    catch (err) { toast(t('error'), 'err'); }
  }));
  view.querySelectorAll('[data-remove]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm(t('confirm_del'))) return;
    try { await api('/api/members/' + b.dataset.remove, { method: 'DELETE' }); navigate('settings'); }
    catch (err) { toast(t('error'), 'err'); }
  }));
}

/* ---------------- entry form ---------------- */
function openEntryForm(type, prefill) {
  if (!S.accounts.length) { toast(t('no_accounts'), 'err'); return; }
  const state = { type: type || 'expense', key: newKey() };
  const accOptions = (sel) => S.accounts.map((a) =>
    '<option value="' + a.id + '"' + (sel === a.id ? ' selected' : '') + '>' + esc(a.name) + ' — ' + fmt(a.balance) + '</option>').join('');
  const render = () => {
    const cats = S.categories.filter((c) => c.kind === state.type);
    const chips = cats.map((c) => '<button type="button" class="chip" data-cat="' + c.id + '">' + esc(catName(c)) + '</button>').join('');
    const p = prefill || {};
    openSheet('<form class="sheet-form" id="entryForm">' +
      '<div class="sheet-head"><h3>' + esc(t('add_tx')) + '</h3><button type="button" class="icon-btn" data-x>' + icon('close') + '</button></div>' +
      '<div class="seg" id="typeSeg">' +
        ['expense', 'income', 'transfer'].map((k) => '<button type="button" data-type="' + k + '"' + (state.type === k ? ' class="on"' : '') + '>' + esc(t('type_' + k)) + '</button>').join('') +
      '</div>' +
      '<label class="amount-label"><span>' + esc(t('amount')) + '</span><input name="amount" inputmode="decimal" required autocomplete="off" placeholder="0.00" value="' + esc(p.amount || '') + '"></label>' +
      (state.type === 'transfer'
        ? '<label><span>' + esc(t('from_account')) + '</span><select name="from_account_id">' + accOptions(p.from_account_id || (S.accounts[0] && S.accounts[0].id)) + '</select></label>' +
          '<label><span>' + esc(t('to_account')) + '</span><select name="to_account_id">' + accOptions(p.to_account_id || (S.accounts[1] && S.accounts[1].id)) + '</select></label>' +
          '<p class="hint">' + esc(t('transfer_note')) + '</p>'
        : '<label><span>' + esc(t('account')) + '</span><select name="account_id">' + accOptions(p.account_id || (S.accounts[0] && S.accounts[0].id)) + '</select></label>' +
          '<div class="chips-label">' + esc(t('category')) + '</div><div class="chips" id="chips">' + chips + '</div>') +
      '<label><span>' + esc(t('date')) + '</span><input name="entry_date" type="date" value="' + esc(p.entry_date || new Date().toISOString().slice(0, 10)) + '"></label>' +
      '<label><span>' + esc(t('description')) + '</span><input name="description" maxlength="200" value="' + esc(p.description || '') + '"></label>' +
      '<label><span>' + esc(t('note')) + '</span><input name="note" maxlength="400" value="' + esc(p.note || '') + '"></label>' +
      '<div class="sheet-actions"><button type="button" class="btn btn-ghost" data-x>' + esc(t('cancel')) + '</button>' +
      '<button class="btn btn-gold" type="submit">' + esc(t('save')) + '</button></div></form>');
    $$('[data-x]').forEach((b) => b.addEventListener('click', closeSheet));
    $$('#typeSeg button').forEach((b) => b.addEventListener('click', () => {
      const amt = $('#entryForm input[name=amount]').value;
      const desc = $('#entryForm input[name=description]').value;
      prefill = { amount: amt, description: desc, entry_date: $('#entryForm input[name=entry_date]').value };
      state.type = b.dataset.type;
      render();
    }));
    $$('#chips .chip').forEach((b) => b.addEventListener('click', () => {
      $$('#chips .chip').forEach((x) => x.classList.remove('on'));
      b.classList.add('on');
    }));
    $('#entryForm').addEventListener('submit', submit);
  };

  async function submit(e) {
    e.preventDefault();
    const f = e.target;
    const btn = f.querySelector('button[type=submit]');
    btn.disabled = true;
    const payload = { type: state.type, amount: f.amount.value, entry_date: f.entry_date.value, description: f.description.value, note: f.note.value };
    if (state.type === 'transfer') {
      payload.from_account_id = f.from_account_id.value;
      payload.to_account_id = f.to_account_id.value;
    } else {
      payload.account_id = f.account_id.value;
      const sel = $('#chips .chip.on');
      payload.category_id = sel ? sel.dataset.cat : null;
    }
    try {
      await api('/api/entries', { method: 'POST', body: payload, headers: { 'Idempotency-Key': state.key } });
      closeSheet();
      await loadAll();
      navigate(S.route);
      toast(t('saved'));
    } catch (err) {
      const msg = {
        amount_invalid: S.lang === 'ar' ? 'المبلغ مش صحيح' : 'Amount is not valid',
        same_account: S.lang === 'ar' ? 'اختار حسابين مختلفين' : 'Pick two different accounts',
        category_kind_mismatch: S.lang === 'ar' ? 'التصنيف مش مناسب للنوع' : 'Category does not match the type',
        unbalanced: S.lang === 'ar' ? 'القيد مش متوازن' : 'Entry does not balance',
      }[err.code] || t('error');
      toast(msg, 'err');
      btn.disabled = false;
    }
  }
  render();
}

/* ---------------- entry detail ---------------- */
async function openEntry(id) {
  let e = S.entries.find((x) => x.id === id);
  if (!e) {
    const out = await api('/api/entries?limit=200');
    e = (out.entries || []).find((x) => x.id === id);
  }
  if (!e) { toast(t('error'), 'err'); return; }
  const lines = (e.lines || []).map((l) =>
    '<div class="line"><span>' + esc(l.account_name) + '</span><b class="num">' + fmt(l.debit ? l.debit : l.credit) + '</b><i>' + (l.debit ? 'D' : 'C') + '</i></div>').join('');
  openSheet('<div class="sheet-form">' +
    '<div class="sheet-head"><h3>' + esc(t('entry_detail')) + '</h3><button type="button" class="icon-btn" data-x>' + icon('close') + '</button></div>' +
    '<div class="detail-amt num ' + (e.type === 'expense' ? 'neg' : e.type === 'transfer' ? 'mut' : 'pos') + '">' + fmt(e.total) + '</div>' +
    '<div class="detail-grid">' +
      '<div><i>' + esc(t('date')) + '</i><b>' + esc(dateLabel(e.entry_date)) + '</b></div>' +
      '<div><i>' + esc(t('category')) + '</i><b>' + esc(e.type === 'transfer' ? t('type_transfer') : catName(e.category)) + '</b></div>' +
      '<div><i>' + esc(t('account')) + '</i><b>' + esc(e.account + (e.counter_account ? ' → ' + e.counter_account : '')) + '</b></div>' +
      '<div><i>' + esc(t('type_income')) + '</i><b>' + esc(t('type_' + e.type)) + '</b></div>' +
    '</div>' +
    (e.description ? '<p class="detail-desc">' + esc(e.description) + '</p>' : '') +
    (e.note ? '<p class="muted">' + esc(e.note) + '</p>' : '') +
    '<div class="lines"><h4>' + esc(t('lines')) + '</h4>' + lines + '</div>' +
    (e.reverses_id ? '<p class="pill warn">' + esc(t('reversed')) + '</p>' : '') +
    (e.reversed_by_id || e.reverses_id ? '' :
      '<p class="hint">' + esc(t('reverse_hint')) + '</p>' +
      '<div class="sheet-actions"><button type="button" class="btn btn-ghost" data-x>' + esc(t('cancel')) + '</button>' +
      '<button class="btn btn-danger" id="revBtn">' + esc(t('reverse')) + '</button></div>') +
    '</div>');
  $$('[data-x]').forEach((b) => b.addEventListener('click', closeSheet));
  const rev = $('#revBtn');
  if (rev) rev.addEventListener('click', async () => {
    if (!confirm(t('confirm_reverse'))) return;
    rev.disabled = true;
    try {
      await api('/api/entries/' + e.id + '/reverse', { method: 'POST', body: {}, headers: { 'Idempotency-Key': newKey() } });
      closeSheet(); await loadAll(); navigate(S.route); toast(t('saved'));
    } catch (err) { toast(err.code === 'already_reversed' ? (S.lang === 'ar' ? 'القيد معكوس قبل كده' : 'Already reversed') : t('error'), 'err'); rev.disabled = false; }
  });
}

/* ---------------- init ---------------- */
document.addEventListener('DOMContentLoaded', () => {
  $$('#nav button, #tabbar button[data-route]').forEach((b) => b.addEventListener('click', () => navigate(b.dataset.route)));
  $('#addBtn').addEventListener('click', () => openEntryForm('expense'));
  const sb = $('#settingsBtn');
  if (sb) sb.addEventListener('click', () => navigate('settings'));
  $('#tabAdd').addEventListener('click', () => openEntryForm('expense'));
  $('#langBtn').addEventListener('click', async () => {
    const next = S.lang === 'ar' ? 'en' : 'ar';
    S.user.lang = next;
    applyLang(next);
    await api('/api/me', { method: 'PATCH', body: { lang: next } }).catch(() => {});
    navigate(S.route);
  });
  $('#sheet').addEventListener('click', (e) => { if (e.target.dataset.close) closeSheet(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });
  window.addEventListener('hashchange', () => navigate(location.hash.replace('#/', '') || 'dashboard'));
  boot();
});

/* ---------------- planning (phase 2) ---------------- */
function progress(pct, color) {
  const p = Math.max(0, Math.min(100, pct));
  return '<div class="cb-track"><span style="width:' + p + '%;background:' + (color || 'var(--gold)') + '"></span></div>';
}

async function renderPlanning(view) {
  const [b, d, g, s] = await Promise.all([api('/api/budgets'), api('/api/debts'), api('/api/goals'), api('/api/subs')]);
  const budgetRows = (b.budgets || []).map((x) =>
    '<div class="plan-row"><div class="pr-top"><span>' + esc(catName(x)) + '</span>' +
    '<b class="num ' + (x.pct >= 100 ? 'neg' : '') + '" dir="ltr">' + fmt(x.spent, {bare:true}) + ' / ' + fmt(x.amount, {bare:true}) + '</b></div>' +
    progress(x.pct, x.pct >= 100 ? 'var(--neg)' : x.pct >= 80 ? '#E0A458' : 'var(--pos)') +
    '<div class="pr-foot"><i class="muted">' + x.pct + '%</i><button class="link danger" data-del-budget="' + x.id + '">' + esc(t('delete')) + '</button></div></div>').join('');

  const debtRows = (d.debts || []).map((x) =>
    '<div class="plan-row"><div class="pr-top"><span>' + esc(x.party) + ' <i class="pill sm">' + esc(x.direction === 'owe' ? t('debt_owe') : t('debt_owed')) + '</i></span>' +
    '<b class="num ' + (x.direction === 'owe' ? 'neg' : 'pos') + '">' + fmt(x.remaining) + '</b></div>' +
    '<div class="pr-foot"><i class="muted">' + esc(t('remaining')) + ' · ' + esc(t('paid')) + ' ' + x.paid_count + '/' + x.installments.length +
    (x.next_due ? ' · ' + esc(t('next_due')) + ' ' + esc(dateLabel(x.next_due)) : '') + '</i>' +
    (x.status === 'open' ? '<button class="btn btn-ghost btn-sm" data-pay-debt="' + x.id + '">' + esc(t('pay_installment')) + '</button>' : '<i class="pill sm">' + esc(t('paid')) + '</i>') +
    '</div></div>').join('');

  const goalRows = (g.goals || []).map((x) =>
    '<div class="plan-row"><div class="pr-top"><span>' + esc(x.name) + '</span><b class="num" dir="ltr">' + fmt(x.saved, {bare:true}) + ' / ' + fmt(x.target, {bare:true}) + '</b></div>' +
    progress(x.pct, 'var(--gold2)') +
    '<div class="pr-foot"><i class="muted">' + x.pct + '%' + (x.target_date ? ' · ' + esc(dateLabel(x.target_date)) : '') + '</i>' +
    '<button class="btn btn-ghost btn-sm" data-contrib="' + x.id + '">' + esc(t('contribute')) + '</button></div></div>').join('');

  const subRows = (s.subscriptions || []).map((x) =>
    '<div class="plan-row"><div class="pr-top"><span>' + esc(x.name) + ' <i class="pill sm">' + esc(t(x.cycle)) + '</i></span><b class="num">' + fmt(x.amount) + '</b></div>' +
    '<div class="pr-foot"><i class="muted">' + esc(t('next_due')) + ' ' + esc(dateLabel(x.next_due)) + '</i>' +
    '<span class="pr-actions"><button class="btn btn-ghost btn-sm" data-pay-sub="' + x.id + '">' + esc(t('pay_now')) + '</button>' +
    '<button class="icon-btn sm danger" data-del-sub="' + x.id + '">' + icon('trash') + '</button></span></div></div>').join('');

  const card = (title, addLabel, addAttr, rows, empty) =>
    '<div class="card card-pad"><div class="card-head"><h3>' + esc(title) + '</h3>' +
    '<button class="btn btn-ghost btn-sm" ' + addAttr + '>' + icon('plus') + '<span>' + esc(addLabel) + '</span></button></div>' +
    '<div class="plan-list">' + (rows || '<div class="empty">' + esc(empty) + '</div>') + '</div></div>';

  view.innerHTML = '<div class="grid two">' +
    card(t('tab_budgets'), t('add_budget'), 'data-add="budget"', budgetRows, t('no_budgets')) +
    card(t('tab_debts'), t('add_debt'), 'data-add="debt"', debtRows, t('no_debts')) +
    card(t('tab_goals'), t('add_goal'), 'data-add="goal"', goalRows, t('no_goals')) +
    card(t('tab_subs'), t('add_sub'), 'data-add="sub"', subRows, t('no_subs')) +
    '</div>';

  view.querySelectorAll('[data-add]').forEach((b2) => b2.addEventListener('click', () => {
    const kind = b2.dataset.add;
    if (kind === 'budget') budgetForm();
    if (kind === 'debt') debtForm();
    if (kind === 'goal') goalForm();
    if (kind === 'sub') subForm();
  }));
  view.querySelectorAll('[data-del-budget]').forEach((b2) => b2.addEventListener('click', async () => {
    if (!confirm(t('confirm_del'))) return;
    await api('/api/budgets/' + b2.dataset.delBudget, { method: 'DELETE' }); navigate('planning');
  }));
  view.querySelectorAll('[data-pay-debt]').forEach((b2) => b2.addEventListener('click', async () => {
    try {
      await api('/api/debts/' + b2.dataset.payDebt + '/pay', { method: 'POST', body: {}, headers: { 'Idempotency-Key': newKey() } });
      await loadAll(); navigate('planning'); toast(t('saved'));
    } catch (e) { toast(t('error'), 'err'); }
  }));
  view.querySelectorAll('[data-contrib]').forEach((b2) => b2.addEventListener('click', () => contributeForm(b2.dataset.contrib)));
  view.querySelectorAll('[data-pay-sub]').forEach((b2) => b2.addEventListener('click', async () => {
    try {
      await api('/api/subs/' + b2.dataset.paySub + '/pay', { method: 'POST', body: {}, headers: { 'Idempotency-Key': newKey() } });
      await loadAll(); navigate('planning'); toast(t('saved'));
    } catch (e) { toast(t('error'), 'err'); }
  }));
  view.querySelectorAll('[data-del-sub]').forEach((b2) => b2.addEventListener('click', async () => {
    if (!confirm(t('confirm_del'))) return;
    await api('/api/subs/' + b2.dataset.delSub, { method: 'DELETE' }); navigate('planning');
  }));
}

function sheetWrap(title, inner, submitLabel) {
  return '<form class="sheet-form" id="planForm"><div class="sheet-head"><h3>' + esc(title) + '</h3>' +
    '<button type="button" class="icon-btn" data-x>' + icon('close') + '</button></div>' + inner +
    '<div class="sheet-actions"><button type="button" class="btn btn-ghost" data-x>' + esc(t('cancel')) + '</button>' +
    '<button class="btn btn-gold" type="submit">' + esc(submitLabel || t('save')) + '</button></div></form>';
}

function bindSheetForm(handler) {
  openSheet(handler.html);
  $$('[data-x]').forEach((b) => b.addEventListener('click', closeSheet));
  $('#planForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type=submit]');
    btn.disabled = true;
    try {
      await handler.submit(e.target);
      closeSheet(); await loadAll(); navigate('planning'); toast(t('saved'));
    } catch (err) { toast(t('error'), 'err'); btn.disabled = false; }
  });
}

function accSelect(name) {
  return '<select name="' + name + '">' + S.accounts.map((a) => '<option value="' + a.id + '">' + esc(a.name) + '</option>').join('') + '</select>';
}

function budgetForm() {
  const cats = S.categories.filter((c) => c.kind === 'expense');
  bindSheetForm({
    html: sheetWrap(t('add_budget'),
      '<label><span>' + esc(t('category')) + '</span><select name="category_id">' + cats.map((c) => '<option value="' + c.id + '">' + esc(catName(c)) + '</option>').join('') + '</select></label>' +
      '<label><span>' + esc(t('amount')) + '</span><input name="amount" inputmode="decimal" required placeholder="0.00"></label>'),
    submit: (f) => api('/api/budgets', { method: 'POST', body: { category_id: f.category_id.value, amount: f.amount.value } }),
  });
}

function debtForm() {
  bindSheetForm({
    html: sheetWrap(t('add_debt'),
      '<label><span>' + esc(t('other')) + '</span><select name="direction"><option value="owe">' + esc(t('debt_owe')) + '</option><option value="owed">' + esc(t('debt_owed')) + '</option></select></label>' +
      '<label><span>' + esc(t('party')) + '</span><input name="party" required maxlength="80"></label>' +
      '<label><span>' + esc(t('amount')) + '</span><input name="total" inputmode="decimal" required placeholder="0.00"></label>' +
      '<label><span>' + esc(t('installments_count')) + '</span><input name="installments" type="number" min="1" max="120" value="1"></label>' +
      '<label><span>' + esc(t('date')) + '</span><input name="start_date" type="date" value="' + new Date().toISOString().slice(0, 10) + '"></label>' +
      '<label><span>' + esc(t('account')) + '</span>' + accSelect('account_id') + '</label>'),
    submit: (f) => api('/api/debts', { method: 'POST', headers: { 'Idempotency-Key': newKey() }, body: {
      direction: f.direction.value, party: f.party.value, total: f.total.value,
      installments: f.installments.value, start_date: f.start_date.value, account_id: f.account_id.value } }),
  });
}

function goalForm() {
  bindSheetForm({
    html: sheetWrap(t('add_goal'),
      '<label><span>' + esc(t('name')) + '</span><input name="name" required maxlength="80"></label>' +
      '<label><span>' + esc(t('target_amount')) + '</span><input name="target" inputmode="decimal" required placeholder="0.00"></label>' +
      '<label><span>' + esc(t('date')) + '</span><input name="target_date" type="date"></label>' +
      '<label><span>' + esc(t('account')) + '</span>' + accSelect('account_id') + '</label>'),
    submit: (f) => api('/api/goals', { method: 'POST', body: {
      name: f.name.value, target: f.target.value, target_date: f.target_date.value || null, account_id: f.account_id.value } }),
  });
}

function contributeForm(goalId) {
  bindSheetForm({
    html: sheetWrap(t('contribute'),
      '<label><span>' + esc(t('amount')) + '</span><input name="amount" inputmode="decimal" required placeholder="0.00"></label>' +
      '<label><span>' + esc(t('from_account')) + '</span>' + accSelect('from_account_id') + '</label>'),
    submit: (f) => api('/api/goals/' + goalId + '/contribute', { method: 'POST', headers: { 'Idempotency-Key': newKey() },
      body: { amount: f.amount.value, from_account_id: f.from_account_id.value } }),
  });
}

function subForm() {
  const cats = S.categories.filter((c) => c.kind === 'expense');
  bindSheetForm({
    html: sheetWrap(t('add_sub'),
      '<label><span>' + esc(t('name')) + '</span><input name="name" required maxlength="80"></label>' +
      '<label><span>' + esc(t('amount')) + '</span><input name="amount" inputmode="decimal" required placeholder="0.00"></label>' +
      '<label><span>' + esc(t('cycle')) + '</span><select name="cycle">' +
        ['monthly', 'quarterly', 'yearly', 'weekly'].map((c) => '<option value="' + c + '">' + esc(t(c)) + '</option>').join('') + '</select></label>' +
      '<label><span>' + esc(t('next_due')) + '</span><input name="next_due" type="date" value="' + new Date().toISOString().slice(0, 10) + '"></label>' +
      '<label><span>' + esc(t('category')) + '</span><select name="category_id"><option value="">—</option>' +
        cats.map((c) => '<option value="' + c.id + '">' + esc(catName(c)) + '</option>').join('') + '</select></label>' +
      '<label><span>' + esc(t('account')) + '</span>' + accSelect('account_id') + '</label>'),
    submit: (f) => api('/api/subs', { method: 'POST', headers: { 'Idempotency-Key': newKey() }, body: {
      name: f.name.value, amount: f.amount.value, cycle: f.cycle.value, next_due: f.next_due.value,
      category_id: f.category_id.value || null, account_id: f.account_id.value } }),
  });
}

async function renderAlerts(container) {
  try {
    const out = await api('/api/alerts');
    const list = out.alerts || [];
    if (!list.length) { container.innerHTML = ''; return; }
    const label = (a) => {
      if (a.kind === 'budget_over' || a.kind === 'budget_near') return t(a.kind) + ': ' + (S.lang === 'ar' ? a.name_ar : a.name_en) + ' (' + a.pct + '%)';
      if (a.kind === 'installment_due') return t('installment_due') + ': ' + a.party + ' — ' + fmt(a.amount) + ' · ' + dateLabel(a.due_date);
      if (a.kind === 'sub_due') return t('sub_due') + ': ' + a.name + ' — ' + fmt(a.amount) + ' · ' + dateLabel(a.due_date);
      if (a.kind === 'goal_reached') return t('goal_reached') + ': ' + a.name;
      return '';
    };
    container.innerHTML = '<div class="alerts">' + list.slice(0, 6).map((a) =>
      '<div class="alert ' + (a.severity === 'high' ? 'hi' : '') + '">' + icon('bolt') + '<span>' + esc(label(a)) + '</span></div>').join('') + '</div>';
  } catch (e) { container.innerHTML = ''; }
}

/* ---------------- statement import (Rajhi PDF) ---------------- */
let PDFJS = null;
async function loadPdfJs() {
  if (PDFJS) return PDFJS;
  const mod = await import('/vendor/pdf.min.mjs');
  mod.GlobalWorkerOptions.workerSrc = '/vendor/pdf.worker.min.mjs';
  PDFJS = mod;
  return mod;
}

function normDate(s) {
  const t = String(s || '').trim();
  let m = t.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return t;
  m = t.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (m) {
    const d = String(m[1]).padStart(2, '0');
    const mo = String(m[2]).padStart(2, '0');
    return m[3] + '-' + mo + '-' + d;
  }
  m = t.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2})$/);
  if (m) return '20' + m[3] + '-' + String(m[2]).padStart(2, '0') + '-' + String(m[1]).padStart(2, '0');
  return '';
}

function parseStatementLines(lines) {
  const rows = [];
  lines.forEach((line) => {
    const tokens = line.split(/\s+/).filter(Boolean);
    const dateTok = tokens.find((t) => normDate(t));
    if (!dateTok) return;
    const date = normDate(dateTok);
    const nums = [];
    tokens.forEach((t) => {
      const clean = t.replace(/[^\d.,-]/g, '');
      if (/^-?\d{1,3}(,\d{3})*(\.\d{1,3})?$/.test(clean) && clean !== '') nums.push(clean);
    });
    if (nums.length < 2) return;
    const balance = nums[nums.length - 1];
    const amount = nums[nums.length - 2];
    const desc = tokens.filter((t) => t !== dateTok && !nums.includes(t)).join(' ').trim();
    rows.push({ date, description: desc || 'حركة من الكشف', amount, balance });
  });
  return rows;
}

async function extractStatementRows(file) {
  const pdfjs = await loadPdfJs();
  const buf = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data: buf }).promise;
  const lines = [];
  for (let p = 1; p <= Math.min(doc.numPages, 40); p++) {
    const page = await doc.getPage(p);
    const tc = await page.getTextContent();
    const byY = new Map();
    tc.items.forEach((it) => {
      if (!it.str || !it.str.trim()) return;
      const y = Math.round(it.transform[5] / 3) * 3;
      if (!byY.has(y)) byY.set(y, []);
      byY.get(y).push({ x: it.transform[4], s: it.str });
    });
    [...byY.entries()].sort((a, b) => b[0] - a[0]).forEach(([, items]) => {
      lines.push(items.sort((a, b) => a.x - b.x).map((i) => i.s.trim()).join(' '));
    });
  }
  return parseStatementLines(lines);
}

async function renderImport(view) {
  const hist = await api('/api/import/history').catch(() => ({ statements: [] }));
  const accs = S.accounts || [];
  const histRows = (hist.statements || []).map((s) =>
    '<div class="plan-row mini"><div class="pr-top"><span>' + esc(dateLabel(String(s.created_at).slice(0, 10))) + '</span>' +
    '<b class="num">' + s.imported_count + ' / ' + s.row_count + '</b></div>' +
    '<i class="muted">' + fmt(s.total_credit) + ' ' + esc(t('income')) + ' · ' + fmt(s.total_debit) + ' ' + esc(t('expense')) + '</i></div>').join('');

  view.innerHTML =
    '<div class="card card-pad" id="impTop">' +
      '<div class="card-head"><h3>' + esc(t('import_title')) + '</h3><span class="pill sm">PDF</span></div>' +
      '<p class="hint">' + esc(t('import_hint')) + '</p>' +
      '<div class="row-form">' +
        '<label><span>' + esc(t('import_account')) + '</span><select id="impAcc">' + accs.map((a) => '<option value="' + a.id + '">' + esc(a.name) + '</option>').join('') + '</select></label>' +
        '<label><span>' + esc(t('import_file')) + '</span><input id="impFile" type="file" accept="application/pdf,.pdf"></label>' +
        '<button class="btn btn-gold" id="impParse">' + esc(t('import_parse')) + '</button>' +
      '</div>' +
      '<div id="impStatus" class="hint"></div>' +
    '</div>' +
    '<div id="impReview"></div>' +
    '<div class="card card-pad"><div class="card-head"><h3>' + esc(t('import_history')) + '</h3></div>' +
      '<div class="nw-rows">' + (histRows || '<div class="empty">' + esc(t('no_data')) + '</div>') + '</div></div>' +
    '<div id="bridgeHost"></div>';

  if ($('#bridgeHost')) renderBridge($('#bridgeHost'));
  const parseBtn = $('#impParse');
  parseBtn.addEventListener('click', async () => {
    const file = $('#impFile').files[0];
    const status = $('#impStatus');
    if (!file) { status.textContent = t('import_pick_file'); return; }
    if (file.size > 8 * 1024 * 1024) { status.textContent = t('import_too_big'); return; }
    status.textContent = t('import_working');
    try {
      const rows = await extractStatementRows(file);
      if (!rows.length) { status.textContent = t('import_no_rows'); return; }
      const out = await api('/api/import/preview', { method: 'POST', body: { rows, account_id: $('#impAcc').value } });
      S.importPreview = out;
      status.textContent = '';
      renderImportReview(out, $('#impAcc').value);
    } catch (err) {
      status.textContent = t('import_failed');
    }
  });
}

function renderImportReview(pv, accountId) {
  const host = $('#impReview');
  const catOptions = (kind, sel) => S.categories.filter((c) => c.kind === (kind === 'credit' ? 'income' : 'expense'))
    .map((c) => '<option value="' + c.id + '"' + (sel === c.id ? ' selected' : '') + '>' + esc(catName(c)) + '</option>').join('');
  const rows = pv.rows.map((r) => {
    const bad = r.balance_ok === false || !r.date || !r.amount;
    const status = r.duplicate ? '<span class="pill sm warn">' + esc(t('import_dup')) + '</span>'
      : bad ? '<span class="pill sm bad">' + esc(t('import_review')) + '</span>'
      : '<span class="pill sm ok">' + esc(t('import_ok')) + '</span>';
    return '<tr class="' + (r.duplicate ? 'row-dup' : bad ? 'row-bad' : '') + '" data-i="' + r.i + '">' +
      '<td><input type="checkbox" class="imp-chk"' + (r.duplicate || !r.amount ? '' : ' checked') + '></td>' +
      '<td class="nowrap">' + esc(r.date || '—') + '</td>' +
      '<td class="imp-desc">' + esc(r.description) + '</td>' +
      '<td><select class="imp-kind"><option value="debit"' + (r.kind !== 'credit' ? ' selected' : '') + '>' + esc(t('expense')) + '</option>' +
        '<option value="credit"' + (r.kind === 'credit' ? ' selected' : '') + '>' + esc(t('income')) + '</option></select></td>' +
      '<td class="num">' + fmt(r.amount) + '</td>' +
      '<td><select class="imp-cat">' + catOptions(r.kind, r.category_id) + '</select></td>' +
      '<td>' + status + '</td></tr>';
  }).join('');

  host.innerHTML =
    '<div class="card card-pad">' +
      '<div class="card-head"><h3>' + esc(t('import_review_title')) + '</h3>' +
        '<span class="pill sm">' + pv.counts.rows + ' ' + esc(t('entries')) + ' · ' + pv.counts.duplicates + ' ' + esc(t('import_dup')) + ' · ' + pv.counts.needs_review + ' ' + esc(t('import_review')) + '</span></div>' +
      (pv.already_imported ? '<p class="hint bad-text">' + esc(t('import_same_file')) + '</p>' : '') +
      '<div class="table-wrap"><table class="tbl imp-tbl"><thead><tr><th></th><th>' + esc(t('date')) + '</th><th>' + esc(t('description')) + '</th><th>' + esc(t('import_kind')) + '</th><th>' + esc(t('amount')) + '</th><th>' + esc(t('category')) + '</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="imp-foot"><div class="imp-totals"><span>' + esc(t('income')) + ': <b class="num pos">' + fmt(pv.totals.credit) + '</b></span>' +
        '<span>' + esc(t('expense')) + ': <b class="num neg">' + fmt(pv.totals.debit) + '</b></span></div>' +
        '<button class="btn btn-gold" id="impCommit">' + esc(t('import_commit')) + '</button></div>' +
    '</div>';

  $('#impCommit').addEventListener('click', async () => {
    const items = [];
    host.querySelectorAll('tr[data-i]').forEach((tr) => {
      const chk = tr.querySelector('.imp-chk');
      if (!chk.checked) return;
      const i = Number(tr.dataset.i);
      const r = pv.rows.find((x) => x.i === i);
      items.push({ date: r.date, description: r.description, amount: r.amount, balance: r.balance, hash: r.hash, kind: tr.querySelector('.imp-kind').value, category_id: tr.querySelector('.imp-cat').value });
    });
    if (!items.length) { toast(t('import_none_selected'), 'err'); return; }
    const btn = $('#impCommit');
    btn.disabled = true;
    try {
      const out = await api('/api/import/commit', { method: 'POST', body: { account_id: accountId, fingerprint: pv.fingerprint, items } });
      toast(t('import_done') + ' ' + out.imported);
      await loadAll();
      navigate('import');
    } catch (err) {
      toast(t('error'), 'err');
      btn.disabled = false;
    }
  });
}


/* ---------------- bank SMS bridge (device + inbox) ---------------- */
async function renderBridge(host) {
  const [dev, inbox] = await Promise.all([
    api('/api/devices').catch(() => ({ devices: [] })),
    api('/api/sms/inbox').catch(() => ({ messages: [] })),
  ]);
  const devRows = (dev.devices || []).map((d) =>
    '<div class="plan-row mini"><div class="pr-top"><span>' + esc(d.name) + ' <i class="muted">· ' + esc(d.last_seen ? dateLabel(String(d.last_seen).slice(0, 10)) : t('never')) + '</i></span>' +
    (d.revoked ? '<span class="pill sm bad">' + esc(t('revoked')) + '</span>'
      : '<button class="icon-btn danger" data-revoke="' + d.id + '" title="' + esc(t('revoke')) + '">' + icon('trash') + '</button>') + '</div></div>').join('');
  const inboxRows = (inbox.messages || []).slice(0, 12).map((m) => {
    const badge = m.status === 'posted' ? '<span class="pill sm ok">' + esc(t('sms_posted')) + '</span>'
      : m.status === 'duplicate' ? '<span class="pill sm warn">' + esc(t('import_dup')) + '</span>'
      : '<span class="pill sm bad">' + esc(t('sms_review')) + '</span>';
    const label = m.status === 'needs_review' ? (m.preview || m.note || '') : (m.merchant || '') + (m.last4 ? ' •' + m.last4 : '');
    return '<div class="plan-row mini"><div class="pr-top"><span>' + esc(String(label).slice(0, 60)) + '</span>' + badge + '</div>' +
      '<i class="muted">' + esc(m.received_at || '') + (m.amount ? ' · ' + fmt(m.kind === 'credit' ? m.amount : -m.amount) : '') + '</i></div>';
  }).join('');

  host.innerHTML =
    '<div class="card card-pad">' +
      '<div class="card-head"><h3>' + esc(t('bridge_title')) + '</h3><span class="pill sm">SMS</span></div>' +
      '<p class="hint">' + esc(t('bridge_hint')) + '</p>' +
      '<div class="nw-rows">' + (devRows || '<div class="empty">' + esc(t('no_devices')) + '</div>') + '</div>' +
      '<form id="devForm" class="sheet-form row-form">' +
        '<label><span>' + esc(t('device_name')) + '</span><input name="name" maxlength="60" placeholder="' + esc(t('device_name_ph')) + '"></label>' +
        '<button class="btn btn-ghost" type="submit">' + esc(t('new_token')) + '</button>' +
      '</form>' +
      '<div id="devToken"></div>' +
      '<hr class="hr">' +
      '<div class="card-head"><h3>' + esc(t('apk_title')) + '</h3><span class="pill sm ok">' + esc(t('apk_ready_badge')) + '</span></div>' +
      '<p class="hint">' + esc(t('apk_hint')) + '</p>' +
      '<a class="btn btn-gold" href="/downloads/money-os-bridge.apk" download>' + icon('download') + '<span>' + esc(t('apk_download')) + '</span></a>' +
      '<div class="apk-steps">' +
        '<div>' + esc(t('apk_step1')) + '</div>' +
        '<div>' + esc(t('apk_step2')) + '</div>' +
        '<div>' + esc(t('apk_step3')) + '</div>' +
        '<i class="muted">' + esc(t('apk_note')) + '</i>' +
      '</div>' +
      '<hr class="hr">' +
      '<div class="card-head"><h3>' + esc(t('sms_inbox')) + '</h3></div>' +
      '<div class="nw-rows">' + (inboxRows || '<div class="empty">' + esc(t('no_data')) + '</div>') + '</div>' +
    '</div>';

  const f = $('#devForm');
  if (f) f.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const out = await api('/api/devices', { method: 'POST', body: { name: f.name.value || 'هاتف' } });
      $('#devToken').innerHTML = '<div class="token-box"><i>' + esc(t('token_once')) + '</i><code dir="ltr">' + esc(out.token) + '</code></div>';
      f.reset();
      renderBridge(host);
    } catch (err) { toast(t('error'), 'err'); }
  });
  host.querySelectorAll('[data-revoke]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm(t('confirm_del'))) return;
    await api('/api/devices/' + b.dataset.revoke, { method: 'DELETE' });
    renderBridge(host);
  }));
}

