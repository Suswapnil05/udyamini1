/**
 * Complete bilingual English & Odia translations for UDYAMINI Customer & SHG Seller
 * Authentication, Registration, Password Recovery, and Seller Status Gate.
 */
export const AUTH_TRANSLATIONS = {
  en: {
    auth_badge_portal: 'UDYAMINI Odisha Portal',
    auth_hero_heading: 'Empowering Women. Celebrating Odisha.',
    auth_hero_subtitle:
      'Connect directly with women-led Self-Help Groups across all 30 districts of Odisha—from heirloom coastal pithas and Sambalpuri weaves to Pattachitra and forest harvests.',
    auth_photo_caption_title: 'Mission Shakti & Women Artisans Collective',
    auth_photo_caption_sub: 'Crafted by Odisha Women Self-Help Groups',
    auth_hl_1_title: 'Discover authentic Odisha products',
    auth_hl_1_desc: 'Traditional pithas, pickles, badi, handloom & handcrafted heritage.',
    auth_hl_2_title: 'Support women-led businesses',
    auth_hl_2_desc: 'Every purchase directly strengthens rural women entrepreneurship.',
    auth_hl_3_title: 'Shop directly from Self-Help Groups',
    auth_hl_3_desc: 'Verified SHG collectives across Cuttack, Puri, Sambalpur & Koraput.',

    auth_select_account_type: 'Choose how you want to use UDYAMINI',
    auth_type_customer: 'Customer',
    auth_type_customer_desc: 'I want to discover and shop Odisha products.',
    auth_type_seller: 'SHG Seller',
    auth_type_seller_desc: 'I want to sell my products through UDYAMINI.',

    auth_tab_login: 'Sign In',
    auth_tab_signup: 'Create Account',
    auth_login_title_customer: 'Welcome Back, Shopper',
    auth_login_title_seller: 'SHG Seller Sign In',
    auth_login_sub_customer: 'Sign in to access your orders, wishlist, saved addresses, and checkout.',
    auth_login_sub_seller:
      'Sign in to open your SHG Seller Dashboard, view application status, or continue onboarding.',
    auth_signup_title_customer: 'Create Customer Account',
    auth_signup_sub_customer: 'Join UDYAMINI to support women entrepreneurs and track orders easily.',
    auth_signup_title_seller: 'Register as SHG Seller',
    auth_signup_sub_seller:
      'Two-step onboarding: first create your login account, then complete full SHG verification.',

    auth_seller_steps_banner: 'Two-Step SHG Seller Registration',
    auth_seller_step1_title: 'Step 1: Seller Account',
    auth_seller_step2_title: 'Step 2: SHG Onboarding & Approval',
    auth_seller_approval_note:
      'Creating an account does not automatically approve an SHG. Access to Seller Dashboard unlocks only after your SHG onboarding application is verified and approved.',

    auth_field_full_name: 'Full Name',
    auth_ph_full_name: 'Subhashree Mohanty',
    auth_field_email: 'Email Address',
    auth_ph_email: 'name@example.com',
    auth_field_mobile: 'Mobile Number',
    auth_ph_mobile: '9437012345',
    auth_field_password: 'Password',
    auth_field_confirm_password: 'Confirm Password',
    auth_field_new_password: 'New Password',
    auth_show_password: 'Show password',
    auth_hide_password: 'Hide password',

    auth_sec_personal: 'Personal Information',
    auth_sec_shg: 'Self-Help Group (SHG) Details',
    auth_sec_consent: 'Policies & Authorization',

    auth_field_shg_name: 'Self-Help Group Name',
    auth_ph_shg_name: 'Maa Mangala Women SHG',
    auth_field_district: 'Odisha District (30 Districts)',
    auth_select_district: 'Select district',
    auth_field_block: 'Block / ULB',
    auth_ph_block: 'Pipili',
    auth_field_village: 'Gram Panchayat / Village',
    auth_ph_village: 'Danagohiri GP / Pipili',
    auth_field_members: 'Number of SHG Members',
    auth_ph_members: '12',
    auth_field_category: 'Primary Product Category',
    auth_select_category: 'Select primary category',

    auth_accept_terms: 'I accept the UDYAMINI',
    auth_terms_link: 'Terms & Conditions',
    auth_accept_privacy: 'I accept the',
    auth_privacy_link: 'Privacy Policy',
    auth_accept_authorized:
      'I confirm that I am an authorized representative of this Self-Help Group.',
    auth_legal_modal_title: 'UDYAMINI Platform Terms & Privacy Overview',
    auth_legal_terms_summary:
      'Customers agree to provide accurate delivery details and respect fair marketplace policies. SHG Sellers must represent genuine women collectives in Odisha and submit authentic products and verification documents.',
    auth_legal_privacy_summary:
      'Your profile, mobile number, and SHG records are stored securely via Supabase with Row-Level Security. Passwords are never stored in browser storage, and personal contact data is never sold to third parties.',
    auth_legal_close: 'I Understand',

    auth_pw_strength_label: 'Password strength',
    auth_pw_weak: 'Weak',
    auth_pw_fair: 'Fair',
    auth_pw_strong: 'Strong',
    auth_pw_hint: 'Use at least 8 characters including letters and numbers.',

    auth_remember_note: 'Sessions are securely persisted by Supabase Auth across page reloads.',
    auth_forgot_link: 'Forgot Password?',
    auth_btn_login: 'Sign In',
    auth_btn_logging_in: 'Signing in...',
    auth_btn_create_customer: 'Create Customer Account',
    auth_btn_create_seller: 'Create Seller Account & Continue',
    auth_btn_creating: 'Creating account...',
    auth_switch_to_signup_prefix: 'New to UDYAMINI?',
    auth_switch_to_signup_link: 'Create an account',
    auth_switch_to_login_prefix: 'Already have an account?',
    auth_switch_to_login_link: 'Sign in here',

    auth_forgot_title: 'Reset Your Password',
    auth_forgot_sub:
      'Enter your registered email address and we will send you a secure password reset link.',
    auth_forgot_submit: 'Send Reset Link',
    auth_forgot_sending: 'Sending reset email...',
    auth_forgot_sent_title: 'Password Reset Email Sent',
    auth_forgot_sent_desc:
      'If an account exists for this email address, a secure password recovery link has been sent. Please check your inbox and spam folder.',
    auth_back_to_login: 'Back to Sign In',

    auth_reset_title: 'Set a New Password',
    auth_reset_sub: 'Choose a strong new password for your UDYAMINI account.',
    auth_reset_submit: 'Update Password',
    auth_reset_updating: 'Updating password...',
    auth_reset_success_title: 'Password Updated Successfully',
    auth_reset_success_desc:
      'Your password has been securely updated. You can now continue using UDYAMINI.',
    auth_reset_expired_title: 'Recovery Link Expired or Invalid',
    auth_reset_expired_desc:
      'For security, password reset links are valid only once and expire quickly. Request a fresh link to continue.',
    auth_request_new_reset: 'Request New Reset Link',

    auth_reg_success_title: 'Account Created Successfully',
    auth_reg_verify_title: 'Verify Your Email Address',
    auth_reg_verify_desc_customer:
      'We sent a verification email to your inbox. Please click the confirmation link, then sign in to access your customer account.',
    auth_reg_verify_desc_seller:
      'We sent a verification email to your inbox. Please verify your email first, then sign in—your SHG Step 1 details are saved locally so you can finish onboarding immediately.',
    auth_verify_sent_to: 'Verification link sent to:',
    auth_resend_prompt: "Didn't receive the email or need a new link?",
    auth_resend_btn: 'Resend Verification Email',
    auth_resending: 'Sending email...',
    auth_resend_success: 'A fresh verification email has been sent. Please check your inbox and spam folder.',
    auth_reg_seller_next_title: 'Step 1 Complete — Continue to SHG Onboarding',
    auth_reg_seller_next_desc:
      'Your UDYAMINI account is active, and your SHG details have been prefilled into Step 2. Complete the full SHG onboarding application so our admin team can verify and activate your Seller Dashboard.',
    auth_btn_continue_onboarding: 'Continue to Step 2: SHG Onboarding',
    auth_btn_go_account: 'Go to My Account',
    auth_btn_explore: 'Explore Marketplace',

    auth_seller_status_badge: 'SHG Verification Status',
    auth_seller_pending_title: 'Your SHG Application Is Under Review',
    auth_seller_pending_desc:
      'Thank you for applying to sell on UDYAMINI. Our verification team is reviewing your Self-Help Group details and documents. Seller Dashboard access unlocks automatically once approved.',
    auth_seller_correction_title: 'Correction Requested on SHG Application',
    auth_seller_correction_desc:
      'Please review the administrator note below and update your SHG onboarding submission so your verification can proceed.',
    auth_seller_rejected_title: 'SHG Application Not Approved',
    auth_seller_rejected_desc:
      'Your previous SHG application was not approved. Please review the reason below or submit updated SHG details through onboarding.',
    auth_seller_suspended_title: 'SHG Seller Storefront Suspended',
    auth_seller_suspended_desc:
      'This SHG seller storefront is currently suspended by platform administration. Please contact UDYAMINI support for clarification.',
    auth_seller_none_title: 'SHG Seller Approval Required',
    auth_seller_none_desc:
      'You are signed in with a standard Customer account. Selecting the Seller option does not grant seller access unless you have an approved Self-Help Group on UDYAMINI.',
    auth_seller_app_id_lbl: 'Application ID',
    auth_seller_shg_lbl: 'SHG Name',
    auth_seller_district_lbl: 'District',
    auth_seller_submitted_lbl: 'Submitted',
    auth_seller_reason_lbl: 'Reviewer Note',
    auth_seller_btn_onboarding: 'Complete SHG Onboarding',
    auth_seller_btn_resubmit: 'Update Application',
    auth_seller_btn_customer_home: 'Go to Customer Marketplace',
    auth_seller_btn_signout: 'Sign Out',

    auth_val_name: 'Please enter your full name (at least 2 characters).',
    auth_val_email: 'Please enter a valid email address.',
    auth_val_mobile: 'Please enter a valid 10-digit Indian mobile number.',
    auth_val_password_min: 'Password must be at least 8 characters with letters and numbers.',
    auth_val_password_required: 'Please enter your password.',
    auth_val_confirm_mismatch: 'Passwords do not match.',
    auth_val_terms: 'Please accept the Terms & Conditions to continue.',
    auth_val_privacy: 'Please accept the Privacy Policy to continue.',
    auth_val_authorized: 'Please confirm you are authorized to represent this SHG.',
    auth_val_shg_name: 'Please enter your Self-Help Group name (at least 3 characters).',
    auth_val_district: 'Please select your Odisha district.',
    auth_val_block: 'Please enter your Block or Urban Local Body name.',
    auth_val_village: 'Please enter your Gram Panchayat or Village name.',
    auth_val_members: 'Enter a valid SHG member count between 2 and 100.',
    auth_val_category: 'Please select a primary product category.',

    auth_err_invalid_creds: 'Incorrect email address or password. Please try again.',
    auth_err_email_unconfirmed:
      'Please verify your email address from your inbox before signing in.',
    auth_err_duplicate_email:
      'An account with this email already exists. Please sign in or reset your password.',
    auth_err_rate_limit:
      'Too many attempts right now. Please wait a minute before trying again.',
    auth_err_invalid_signup_email:
      'This email address was rejected by Supabase Auth (dummy/test addresses like 123@gmail.com are blocked). Please enter a valid email address.',
    auth_err_email_rate_limit:
      'Supabase built-in email confirmation rate limit (2 emails/hour) was reached. Wait a bit or disable "Confirm email" in Supabase Dashboard → Authentication → Providers → Email.',
    auth_err_signup_disabled:
      'New user signups are currently disabled in Supabase Authentication settings. Please enable Email signups in the Supabase Dashboard.',
    auth_err_network:
      'Unable to reach UDYAMINI authentication servers. Check your internet connection and retry.',
    auth_err_weak_pw:
      'Please choose a stronger password (at least 8 characters with letters and numbers).',
    auth_err_same_pw: 'New password must be different from your current password.',
    auth_err_generic: 'Authentication could not be completed. Please check your details and try again.',
    auth_unconfigured_banner:
      'Supabase environment variables are not configured in this runtime.',
    auth_unconfigured_action:
      'Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env / .env.local (local) or Vercel Project Settings → Environment Variables and trigger a rebuild/redeploy. Missing:',
    theme_light: 'Light',
    theme_dark: 'Dark',
    theme_aria_label: 'Color theme switcher',
    theme_switch_to_dark: 'Switch to dark mode',
    theme_switch_to_light: 'Switch to light mode',
  },
  or: {
    auth_badge_portal: 'ଉଦ୍ୟମିନୀ ଓଡ଼ିଶା ପୋର୍ଟାଲ୍',
    auth_hero_heading: 'ମହିଳା ସଶକ୍ତିକରଣ। ଓଡ଼ିଶାର ଗୌରବ।',
    auth_hero_subtitle:
      'ଓଡ଼ିଶାର ୩୦ଟି ଜିଲ୍ଲାର ମହିଳା ସ୍ୱୟଂ ସହାୟକ ଗୋଷ୍ଠୀ (SHG) ସହ ସିଧାସଳଖ ଯୋଡ଼ି ହୁଅନ୍ତୁ — ପାରମ୍ପରିକ ପିଠା, ଆଚାର, ସମ୍ବଲପୁରୀ ହସ୍ତତନ୍ତ ଓ ପଟ୍ଟଚିତ୍ର କଳା।',
    auth_photo_caption_title: 'ମିଶନ ଶକ୍ତି ଓ ମହିଳା କାରିଗର ସମୂହ',
    auth_photo_caption_sub: 'ଓଡ଼ିଶାର ମହିଳା ସ୍ୱୟଂ ସହାୟକ ଗୋଷ୍ଠୀ ଦ୍ୱାରା ପ୍ରସ୍ତୁତ',
    auth_hl_1_title: 'ଅସଲି ଓଡ଼ିଆ ସାମଗ୍ରୀ ଖୋଜନ୍ତୁ',
    auth_hl_1_desc: 'ପାରମ୍ପରିକ ପିଠା, ଆଚାର, ବଡ଼ି, ହସ୍ତତନ୍ତ ଓ ହସ୍ତଶିଳ୍ପ।',
    auth_hl_2_title: 'ମହିଳା ଉଦ୍ୟୋଗୀଙ୍କୁ ସମର୍ଥନ କରନ୍ତୁ',
    auth_hl_2_desc: 'ପ୍ରତିଟି କ୍ରୟ ଗ୍ରାମୀଣ ମହିଳାଙ୍କ ଆତ୍ମନିର୍ଭରଶୀଳତା ବୃଦ୍ଧି କରେ।',
    auth_hl_3_title: 'ସିଧାସଳଖ SHG ରୁ କିଣନ୍ତୁ',
    auth_hl_3_desc: 'କଟକ, ପୁରୀ, ସମ୍ବଲପୁର ଓ କୋରାପୁଟର ଯାଞ୍ଚକୃତ SHG ଗୋଷ୍ଠୀ।',

    auth_select_account_type: 'ଉଦ୍ୟମିନୀ ବ୍ୟବହାର କରିବାର ପ୍ରକାର ବାଛନ୍ତୁ',
    auth_type_customer: 'ଗ୍ରାହକ',
    auth_type_customer_desc: 'ମୁଁ ଓଡ଼ିଶାର ସାମଗ୍ରୀ ଖୋଜିବା ଓ କିଣିବାକୁ ଚାହୁଁଛି।',
    auth_type_seller: 'SHG ବିକ୍ରେତା',
    auth_type_seller_desc: 'ମୁଁ ଉଦ୍ୟମିନୀ ମାଧ୍ୟମରେ ମୋର ସାମଗ୍ରୀ ବିକ୍ରି କରିବାକୁ ଚାହୁଁଛି।',

    auth_tab_login: 'ଲଗଇନ୍',
    auth_tab_signup: 'ନୂଆ ଆକାଉଣ୍ଟ',
    auth_login_title_customer: 'ପୁନଃ ସ୍ୱାଗତ, ଗ୍ରାହକ',
    auth_login_title_seller: 'SHG ବିକ୍ରେତା ଲଗଇନ୍',
    auth_login_sub_customer: 'ଆପଣଙ୍କ ଅର୍ଡର, ପସନ୍ଦ ତାଲିକା, ଠିକଣା ଏବଂ ଚେକଆଉଟ୍ ଦେଖିବା ପାଇଁ ଲଗଇନ୍ କରନ୍ତୁ।',
    auth_login_sub_seller:
      'SHG ଡ୍ୟାସବୋର୍ଡ, ଆବେଦନ ସ୍ଥିତି କିମ୍ବା ଅନ୍‌ବୋର୍ଡିଂ ଜାରି ରଖିବା ପାଇଁ ଲଗଇନ୍ କରନ୍ତୁ।',
    auth_signup_title_customer: 'ଗ୍ରାହକ ଆକାଉଣ୍ଟ ଖୋଲନ୍ତୁ',
    auth_signup_sub_customer: 'ମହିଳା ଉଦ୍ୟୋଗୀଙ୍କୁ ସମର୍ଥନ କରିବା ଓ ସହଜରେ ଅର୍ଡର ଟ୍ରାକ୍ କରିବାକୁ ଯୋଗ ଦିଅନ୍ତୁ।',
    auth_signup_title_seller: 'SHG ବିକ୍ରେତା ପଞ୍ଜୀକରଣ',
    auth_signup_sub_seller:
      'ଦୁଇଟି ସୋପାନ: ପ୍ରଥମେ ଲଗଇନ୍ ଆକାଉଣ୍ଟ ଖୋଲନ୍ତୁ, ତା’ପରେ SHG ଯାଞ୍ଚ ସମ୍ପୂର୍ଣ୍ଣ କରନ୍ତୁ।',

    auth_seller_steps_banner: 'ଦୁଇ-ସୋପାନ SHG ବିକ୍ରେତା ପଞ୍ଜୀକରଣ',
    auth_seller_step1_title: 'ସୋପାନ ୧: ବିକ୍ରେତା ଆକାଉଣ୍ଟ',
    auth_seller_step2_title: 'ସୋପାନ ୨: SHG ଅନ୍‌ବୋର୍ଡିଂ ଓ ଅନୁମୋଦନ',
    auth_seller_approval_note:
      'କେବଳ ଆକାଉଣ୍ଟ ଖୋଲିଲେ SHG ସ୍ୱୟଂଚାଳିତ ଭାବେ ଅନୁମୋଦିତ ହୁଏ ନାହିଁ। ଆପଣଙ୍କ SHG ଆବେଦନ ଯାଞ୍ଚ ଓ ଅନୁମୋଦିତ ହେବା ପରେ ହିଁ ବିକ୍ରେତା ଡ୍ୟାସବୋର୍ଡ ଖୋଲିବ।',

    auth_field_full_name: 'ସମ୍ପୂର୍ଣ୍ଣ ନାମ',
    auth_ph_full_name: 'ଶୁଭଶ୍ରୀ ମହାନ୍ତି',
    auth_field_email: 'ଇମେଲ୍ ଠିକଣା',
    auth_ph_email: 'name@example.com',
    auth_field_mobile: 'ମୋବାଇଲ୍ ନମ୍ବର',
    auth_ph_mobile: '9437012345',
    auth_field_password: 'ପାସୱାର୍ଡ',
    auth_field_confirm_password: 'ପାସୱାର୍ଡ ନିଶ୍ଚିତ କରନ୍ତୁ',
    auth_field_new_password: 'ନୂଆ ପାସୱାର୍ଡ',
    auth_show_password: 'ପାସୱାର୍ଡ ଦେଖାନ୍ତୁ',
    auth_hide_password: 'ପାସୱାର୍ଡ ଲୁଚାନ୍ତୁ',

    auth_sec_personal: 'ବ୍ୟକ୍ତିଗତ ସୂଚନା',
    auth_sec_shg: 'ସ୍ୱୟଂ ସହାୟକ ଗୋଷ୍ଠୀ (SHG) ବିବରଣୀ',
    auth_sec_consent: 'ନିୟମାବଳୀ ଓ ଅନୁମତି',

    auth_field_shg_name: 'SHG / ଗୋଷ୍ଠୀ ନାମ',
    auth_ph_shg_name: 'ମା ମଙ୍ଗଳା ମହିଳା SHG',
    auth_field_district: 'ଓଡ଼ିଶାର ଜିଲ୍ଲା (୩୦ ଜିଲ୍ଲା)',
    auth_select_district: 'ଜିଲ୍ଲା ବାଛନ୍ତୁ',
    auth_field_block: 'ବ୍ଲକ୍ / ପୌରାଞ୍ଚଳ',
    auth_ph_block: 'ପିପିଲି',
    auth_field_village: 'ଗ୍ରାମ ପଞ୍ଚାୟତ / ଗ୍ରାମ',
    auth_ph_village: 'ଦାନଗୋହିରୀ GP / ପିପିଲି',
    auth_field_members: 'SHG ସଦସ୍ୟା ସଂଖ୍ୟା',
    auth_ph_members: '12',
    auth_field_category: 'ମୁଖ୍ୟ ଉତ୍ପାଦ ଶ୍ରେଣୀ',
    auth_select_category: 'ମୁଖ୍ୟ ଶ୍ରେଣୀ ବାଛନ୍ତୁ',

    auth_accept_terms: 'ମୁଁ ଉଦ୍ୟମିନୀର',
    auth_terms_link: 'ସର୍ତ୍ତାବଳୀ ଓ ନିୟମ',
    auth_accept_privacy: 'ମୁଁ ସ୍ୱୀକାର କରୁଛି',
    auth_privacy_link: 'ଗୋପନୀୟତା ନୀତି',
    auth_accept_authorized:
      'ମୁଁ ନିଶ୍ଚିତ କରୁଛି ଯେ ମୁଁ ଏହି SHG ର ଜଣେ ଅଧିକୃତ ପ୍ରତିନିଧି ଅଟେ।',
    auth_legal_modal_title: 'ଉଦ୍ୟମିନୀ ସର୍ତ୍ତାବଳୀ ଓ ଗୋପନୀୟତା ନୀତି',
    auth_legal_terms_summary:
      'ଗ୍ରାହକମାନେ ସଠିକ୍ ଡେଲିଭରି ଠିକଣା ଦେବାକୁ ସମ୍ମତ। SHG ବିକ୍ରେତାମାନେ ଓଡ଼ିଶାର ପ୍ରକୃତ ମହିଳା ଗୋଷ୍ଠୀ ହେବା ସହ ସଠିକ୍ ସାମଗ୍ରୀ ଓ କାଗଜପତ୍ର ଦାଖଲ କରିବେ।',
    auth_legal_privacy_summary:
      'ଆପଣଙ୍କ ପ୍ରୋଫାଇଲ୍ ଓ SHG ତଥ୍ୟ Supabase RLS ଦ୍ୱାରା ସୁରକ୍ଷିତ। ପାସୱାର୍ଡ କେବେ ବି localStorage ରେ ରଖାଯାଏ ନାହିଁ।',
    auth_legal_close: 'ବୁଝିଗଲି',

    auth_pw_strength_label: 'ପାସୱାର୍ଡ ଶକ୍ତି',
    auth_pw_weak: 'ଦୁର୍ବଳ',
    auth_pw_fair: 'ମଧ୍ୟମ',
    auth_pw_strong: 'ଦୃଢ଼',
    auth_pw_hint: 'ଅକ୍ଷର ଏବଂ ସଂଖ୍ୟା ସହ ଅତିକମରେ ୮ ଅକ୍ଷର ବ୍ୟବହାର କରନ୍ତୁ।',

    auth_remember_note: 'ଆପଣଙ୍କ ଲଗଇନ୍ ସେସନ୍ Supabase Auth ଦ୍ୱାରା ସୁରକ୍ଷିତ ଭାବେ ସଂରକ୍ଷିତ ରହେ।',
    auth_forgot_link: 'ପାସୱାର୍ଡ ଭୁଲିଯାଇଛନ୍ତି?',
    auth_btn_login: 'ଲଗଇନ୍ କରନ୍ତୁ',
    auth_btn_logging_in: 'ଲଗଇନ୍ ହେଉଛି...',
    auth_btn_create_customer: 'ଗ୍ରାହକ ଆକାଉଣ୍ଟ ଖୋଲନ୍ତୁ',
    auth_btn_create_seller: 'ବିକ୍ରେତା ଆକାଉଣ୍ଟ ଖୋଲି ଆଗକୁ ବଢ଼ନ୍ତୁ',
    auth_btn_creating: 'ଆକାଉଣ୍ଟ ସୃଷ୍ଟି ହେଉଛି...',
    auth_switch_to_signup_prefix: 'ଉଦ୍ୟମିନୀରେ ନୂଆ କି?',
    auth_switch_to_signup_link: 'ନୂଆ ଆକାଉଣ୍ଟ ଖୋଲନ୍ତୁ',
    auth_switch_to_login_prefix: 'ଆଗରୁ ଆକାଉଣ୍ଟ ଅଛି କି?',
    auth_switch_to_login_link: 'ଏଠାରେ ଲଗଇନ୍ କରନ୍ତୁ',

    auth_forgot_title: 'ପାସୱାର୍ଡ ରିସେଟ୍ କରନ୍ତୁ',
    auth_forgot_sub:
      'ଆପଣଙ୍କ ପଞ୍ଜୀକୃତ ଇମେଲ୍ ଲେଖନ୍ତୁ; ଆମେ ଏକ ସୁରକ୍ଷିତ ପାସୱାର୍ଡ ରିସେଟ୍ ଲିଙ୍କ୍ ପଠାଇବୁ।',
    auth_forgot_submit: 'ରିସେଟ୍ ଲିଙ୍କ୍ ପଠାନ୍ତୁ',
    auth_forgot_sending: 'ଇମେଲ୍ ପଠାଯାଉଛି...',
    auth_forgot_sent_title: 'ରିସେଟ୍ ଇମେଲ୍ ପଠାଯାଇଛି',
    auth_forgot_sent_desc:
      'ଯଦି ଏହି ଇମେଲ୍‌ରେ ଆକାଉଣ୍ଟ ଥାଏ, ତେବେ ପାସୱାର୍ଡ ରିସେଟ୍ ଲିଙ୍କ୍ ପଠାଯାଇଛି। ଦୟାକରି ଇନବକ୍ସ ଓ ସ୍ପାମ୍ ଫୋଲ୍ଡର ଯାଞ୍ଚ କରନ୍ତୁ।',
    auth_back_to_login: 'ଲଗଇନ୍ କୁ ଫେରନ୍ତୁ',

    auth_reset_title: 'ନୂଆ ପାସୱାର୍ଡ ସେଟ୍ କରନ୍ତୁ',
    auth_reset_sub: 'ଆପଣଙ୍କ ଉଦ୍ୟମିନୀ ଆକାଉଣ୍ଟ ପାଇଁ ଏକ ନୂଆ ଦୃଢ଼ ପାସୱାର୍ଡ ଦିଅନ୍ତୁ।',
    auth_reset_submit: 'ପାସୱାର୍ଡ ଅପଡେଟ୍ କରନ୍ତୁ',
    auth_reset_updating: 'ଅପଡେଟ୍ ହେଉଛି...',
    auth_reset_success_title: 'ପାସୱାର୍ଡ ସଫଳତାର ସହ ବଦଳିଛି',
    auth_reset_success_desc:
      'ଆପଣଙ୍କ ନୂଆ ପାସୱାର୍ଡ ସେଭ୍ ହୋଇଛି। ଏବେ ଆପଣ ଉଦ୍ୟମିନୀ ବ୍ୟବହାର ଜାରି ରଖିପାରିବେ।',
    auth_reset_expired_title: 'ରିକଭରି ଲିଙ୍କ୍ ସମାପ୍ତ କିମ୍ବା ଅମାନ୍ୟ',
    auth_reset_expired_desc:
      'ସୁରକ୍ଷା ପାଇଁ ପାସୱାର୍ଡ ରିସେଟ୍ ଲିଙ୍କ୍ କେବଳ ଥରେ କାମ କରେ। ଦୟାକରି ଏକ ନୂଆ ଲିଙ୍କ୍ ଅନୁରୋଧ କରନ୍ତୁ।',
    auth_request_new_reset: 'ନୂଆ ରିସେଟ୍ ଲିଙ୍କ୍ ମାଗନ୍ତୁ',

    auth_reg_success_title: 'ଆକାଉଣ୍ଟ ସଫଳତାର ସହ ସୃଷ୍ଟି ହୋଇଛି',
    auth_reg_verify_title: 'ଆପଣଙ୍କ ଇମେଲ୍ ଯାଞ୍ଚ କରନ୍ତୁ',
    auth_reg_verify_desc_customer:
      'ଆପଣଙ୍କ ଇମେଲ୍‌କୁ ଏକ ଯାଞ୍ଚ ଲିଙ୍କ୍ ପଠାଯାଇଛି। ନିଶ୍ଚିତ କରିବା ପରେ ଦୟାକରି ଲଗଇନ୍ କରନ୍ତୁ।',
    auth_reg_verify_desc_seller:
      'ଆପଣଙ୍କ ଇମେଲ୍‌କୁ ଏକ ଯାଞ୍ଚ ଲିଙ୍କ୍ ପଠାଯାଇଛି। ଇମେଲ୍ ନିଶ୍ଚିତ କରି ଲଗଇନ୍ କରନ୍ତୁ — ଆପଣଙ୍କ SHG ସୋପାନ-୧ ସୂଚନା ଅନ୍‌ବୋର୍ଡିଂ ପାଇଁ ସଂରକ୍ଷିତ ଅଛି।',
    auth_verify_sent_to: 'ଯାଞ୍ଚ ଲିଙ୍କ୍ ପଠାଯାଇଥିବା ଇମେଲ୍:',
    auth_resend_prompt: 'ଇମେଲ୍ ପାଇନାହାନ୍ତି କିମ୍ବା ନୂଆ ଲିଙ୍କ୍ ଦରକାର କି?',
    auth_resend_btn: 'ଯାଞ୍ଚ ଇମେଲ୍ ପୁଣି ପଠାନ୍ତୁ',
    auth_resending: 'ଇମେଲ୍ ପଠାଯାଉଛି...',
    auth_resend_success: 'ଏକ ନୂଆ ଯାଞ୍ଚ ଇମେଲ୍ ପଠାଯାଇଛି। ଦୟାକରି ଇନବକ୍ସ ଓ ସ୍ପାମ୍ ଫୋଲ୍ଡର ଯାଞ୍ଚ କରନ୍ତୁ।',
    auth_reg_seller_next_title: 'ସୋପାନ ୧ ସମ୍ପୂର୍ଣ୍ଣ — SHG ଅନ୍‌ବୋର୍ଡିଂ କୁ ଯାଆନ୍ତୁ',
    auth_reg_seller_next_desc:
      'ଆପଣଙ୍କ ଆକାଉଣ୍ଟ ସକ୍ରିୟ ଅଛି ଓ SHG ସୂଚନା ସୋପାନ-୨ ରେ ପୂରଣ ହୋଇଛି। ସମ୍ପୂର୍ଣ୍ଣ SHG ଆବେଦନ ଦାଖଲ କଲେ ପ୍ରଶାସକଙ୍କ ଯାଞ୍ଚ ପରେ ବିକ୍ରେତା ଡ୍ୟାସବୋର୍ଡ ଖୋଲିବ।',
    auth_btn_continue_onboarding: 'ସୋପାନ ୨: SHG ଅନ୍‌ବୋର୍ଡିଂ କୁ ଯାଆନ୍ତୁ',
    auth_btn_go_account: 'ମୋ ଆକାଉଣ୍ଟକୁ ଯାଆନ୍ତୁ',
    auth_btn_explore: 'ବଜାର ଦେଖନ୍ତୁ',

    auth_seller_status_badge: 'SHG ଯାଞ୍ଚ ସ୍ଥିତି',
    auth_seller_pending_title: 'ଆପଣଙ୍କ SHG ଆବେଦନ ଯାଞ୍ଚାଧୀନ ଅଛି',
    auth_seller_pending_desc:
      'ଉଦ୍ୟମିନୀରେ ଆବେଦନ କରିଥିବାରୁ ଧନ୍ୟବାଦ। ଆମ ଦଳ ଆପଣଙ୍କ SHG ତଥ୍ୟ ଓ କାଗଜପତ୍ର ଯାଞ୍ଚ କରୁଛନ୍ତି। ଅନୁମୋଦନ ପରେ ବିକ୍ରେତା ଡ୍ୟାସବୋର୍ଡ ଆପେ ଖୋଲିବ।',
    auth_seller_correction_title: 'SHG ଆବେଦନରେ ସଂଶୋଧନ ଆବଶ୍ୟକ',
    auth_seller_correction_desc:
      'ଦୟାକରି ନିମ୍ନଲିଖିତ ପ୍ରଶାସକଙ୍କ ମନ୍ତବ୍ୟ ଦେଖନ୍ତୁ ଏବଂ ଆପଣଙ୍କ SHG ଅନ୍‌ବୋର୍ଡିଂ ତଥ୍ୟ ଅପଡେଟ୍ କରନ୍ତୁ।',
    auth_seller_rejected_title: 'SHG ଆବେଦନ ଅନୁମୋଦିତ ହୋଇନାହିଁ',
    auth_seller_rejected_desc:
      'ଆପଣଙ୍କ ପୂର୍ବ SHG ଆବେଦନ ଗୃହୀତ ହୋଇନାହିଁ। କାରଣ ଦେଖି ସଠିକ୍ ତଥ୍ୟ ସହ ପୁନଃ ଆବେଦନ କରନ୍ତୁ।',
    auth_seller_suspended_title: 'SHG ବିକ୍ରେତା ଆକାଉଣ୍ଟ ସ୍ଥଗିତ ଅଛି',
    auth_seller_suspended_desc:
      'ଏହି SHG ଷ୍ଟୋରଫ୍ରଣ୍ଟ ବର୍ତ୍ତମାନ ପ୍ରଶାସନ ଦ୍ୱାରା ସ୍ଥଗିତ ଅଛି। ସହାୟତା ପାଇଁ ଯୋଗାଯୋଗ କରନ୍ତୁ।',
    auth_seller_none_title: 'SHG ବିକ୍ରେତା ଅନୁମୋଦନ ଆବଶ୍ୟକ',
    auth_seller_none_desc:
      'ଆପଣ ଏକ ସାଧାରଣ ଗ୍ରାହକ ଆକାଉଣ୍ଟରେ ଲଗଇନ୍ କରିଛନ୍ତି। ଅନୁମୋଦିତ SHG ବିନା ବିକ୍ରେତା ଡ୍ୟାସବୋର୍ଡ ପ୍ରବେଶ ଅନୁମତି ମିଳିବ ନାହିଁ।',
    auth_seller_app_id_lbl: 'ଆବେଦନ ID',
    auth_seller_shg_lbl: 'SHG ନାମ',
    auth_seller_district_lbl: 'ଜିଲ୍ଲା',
    auth_seller_submitted_lbl: 'ଦାଖଲ ତାରିଖ',
    auth_seller_reason_lbl: 'ଯାଞ୍ଚ ମନ୍ତବ୍ୟ',
    auth_seller_btn_onboarding: 'SHG ଅନ୍‌ବୋର୍ଡିଂ ସମ୍ପୂର୍ଣ୍ଣ କରନ୍ତୁ',
    auth_seller_btn_resubmit: 'ଆବେଦନ ଅପଡେଟ୍ କରନ୍ତୁ',
    auth_seller_btn_customer_home: 'ଗ୍ରାହକ ବଜାରକୁ ଯାଆନ୍ତୁ',
    auth_seller_btn_signout: 'ସାଇନ୍ ଆଉଟ୍',

    auth_val_name: 'ଦୟାକରି ଆପଣଙ୍କ ସମ୍ପୂର୍ଣ୍ଣ ନାମ ଲେଖନ୍ତୁ (ଅତିକମରେ ୨ ଅକ୍ଷର)।',
    auth_val_email: 'ଦୟାକରି ଏକ ବୈଧ ଇମେଲ୍ ଠିକଣା ଲେଖନ୍ତୁ।',
    auth_val_mobile: 'ଦୟାକରି ଏକ ବୈଧ ୧୦-ଅଙ୍କ ବିଶିଷ୍ଟ ଭାରତୀୟ ମୋବାଇଲ୍ ନମ୍ବର ଲେଖନ୍ତୁ।',
    auth_val_password_min: 'ପାସୱାର୍ଡ ଅତିକମରେ ୮ ଅକ୍ଷର (ଅକ୍ଷର ଓ ସଂଖ୍ୟା ସହ) ହେବା ଉଚିତ୍।',
    auth_val_password_required: 'ଦୟାକରି ପାସୱାର୍ଡ ଲେଖନ୍ତୁ।',
    auth_val_confirm_mismatch: 'ଦୁଇଟି ପାସୱାର୍ଡ ସମାନ ନୁହେଁ।',
    auth_val_terms: 'ଆଗକୁ ବଢ଼ିବାକୁ ସର୍ତ୍ତାବଳୀ ଓ ନିୟମ ସ୍ୱୀକାର କରନ୍ତୁ।',
    auth_val_privacy: 'ଆଗକୁ ବଢ଼ିବାକୁ ଗୋପନୀୟତା ନୀତି ସ୍ୱୀକାର କରନ୍ତୁ।',
    auth_val_authorized: 'ଆପଣ ଏହି SHG ର ଅଧିକୃତ ପ୍ରତିନିଧି ବୋଲି ନିଶ୍ଚିତ କରନ୍ତୁ।',
    auth_val_shg_name: 'ଦୟାକରି SHG ନାମ ଲେଖନ୍ତୁ (ଅତିକମରେ ୩ ଅକ୍ଷର)।',
    auth_val_district: 'ଦୟାକରି ଆପଣଙ୍କ ଓଡ଼ିଶା ଜିଲ୍ଲା ବାଛନ୍ତୁ।',
    auth_val_block: 'ଦୟାକରି ଆପଣଙ୍କ ବ୍ଲକ୍ ବା ପୌରାଞ୍ଚଳ ନାମ ଲେଖନ୍ତୁ।',
    auth_val_village: 'ଦୟାକରି ଗ୍ରାମ ପଞ୍ଚାୟତ କିମ୍ବା ଗ୍ରାମ ନାମ ଲେଖନ୍ତୁ।',
    auth_val_members: '୨ ରୁ ୧୦୦ ମଧ୍ୟରେ ସଦସ୍ୟା ସଂଖ୍ୟା ଲେଖନ୍ତୁ।',
    auth_val_category: 'ଦୟାକରି ଏକ ମୁଖ୍ୟ ଉତ୍ପାଦ ଶ୍ରେଣୀ ବାଛନ୍ତୁ।',

    auth_err_invalid_creds: 'ଇମେଲ୍ କିମ୍ବା ପାସୱାର୍ଡ ଭୁଲ୍ ଅଛି। ଦୟାକରି ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।',
    auth_err_email_unconfirmed:
      'ଲଗଇନ୍ କରିବା ପୂର୍ବରୁ ଦୟାକରି ଇମେଲ୍ ଇନବକ୍ସରୁ ଯାଞ୍ଚ ସମ୍ପୂର୍ଣ୍ଣ କରନ୍ତୁ।',
    auth_err_duplicate_email:
      'ଏହି ଇମେଲ୍‌ରେ ଆଗରୁ ଏକ ଆକାଉଣ୍ଟ ଅଛି। ଦୟାକରି ଲଗଇନ୍ କରନ୍ତୁ କିମ୍ବା ପାସୱାର୍ଡ ରିସେଟ୍ କରନ୍ତୁ।',
    auth_err_rate_limit:
      'ଅତ୍ୟଧିକ ପ୍ରୟାସ ହୋଇଛି। ଦୟାକରି ଏକ ମିନିଟ୍ ଅପେକ୍ଷା କରି ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।',
    auth_err_invalid_signup_email:
      'ଏହି ଇମେଲ୍ ଠିକଣା Supabase Auth ଦ୍ୱାରା ଅଗ୍ରାହ୍ୟ ହୋଇଛି (123@gmail.com ପରି ଡମି ଇମେଲ୍ ଗ୍ରହଣୀୟ ନୁହେଁ)। ଦୟାକରି ଏକ ସଠିକ୍ ଇମେଲ୍ ଦିଅନ୍ତୁ।',
    auth_err_email_rate_limit:
      'Supabase ର ବିଲ୍ଟ-ଇନ୍ ଇମେଲ୍ ଯାଞ୍ଚ ସୀମା (ଘଣ୍ଟାକୁ ୨ଟି ଇମେଲ୍) ପୂର୍ଣ୍ଣ ହୋଇଛି। କିଛି ସମୟ ଅପେକ୍ଷା କରନ୍ତୁ କିମ୍ବା Supabase Dashboard ରେ "Confirm email" ବନ୍ଦ କରନ୍ତୁ।',
    auth_err_signup_disabled:
      'Supabase Authentication ସେଟିଂସ୍‌ରେ ନୂଆ ସାଇନ୍‌ଅପ୍ ବର୍ତ୍ତମାନ ବନ୍ଦ ଅଛି। ଦୟାକରି Supabase Dashboard ରେ Email ସାଇନ୍‌ଅପ୍ ଚାଲୁ କରନ୍ତୁ।',
    auth_err_network:
      'ଇଣ୍ଟରନେଟ୍ ସଂଯୋଗ କିମ୍ବା ସର୍ଭର ସହ ଯୋଡ଼ି ହେଉନାହିଁ। ଦୟାକରି ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।',
    auth_err_weak_pw:
      'ଦୟାକରି ଏକ ଦୃଢ଼ ପାସୱାର୍ଡ ଦିଅନ୍ତୁ (ଅକ୍ଷର ଓ ସଂଖ୍ୟା ସହ ଅତିକମରେ ୮ ଅକ୍ଷର)।',
    auth_err_same_pw: 'ନୂଆ ପାସୱାର୍ଡ ପୁରୁଣା ପାସୱାର୍ଡ ଠାରୁ ଭିନ୍ନ ହେବା ଆବଶ୍ୟକ।',
    auth_err_generic: 'ପ୍ରମାଣୀକରଣ ସମ୍ପୂର୍ଣ୍ଣ ହୋଇପାରିଲା ନାହିଁ। ଦୟାକରି ତଥ୍ୟ ଯାଞ୍ଚ କରନ୍ତୁ।',
    auth_unconfigured_banner:
      'ଏହି ପରିବେଶରେ Supabase କନଫିଗରେସନ୍ ଉପଲବ୍ଧ ନାହିଁ।',
    auth_unconfigured_action:
      'ସ୍ଥାନୀୟ .env / .env.local କିମ୍ବା Vercel Project Settings → Environment Variables ରେ VITE_SUPABASE_URL ଓ VITE_SUPABASE_ANON_KEY ସେଟ୍ କରି ପୁନଃ ବିଲ୍ଡ କରନ୍ତୁ। ଅନୁପସ୍ଥିତ:',
    theme_light: 'ଆଲୋକ',
    theme_dark: 'ଅନ୍ଧାର',
    theme_aria_label: 'ରଙ୍ଗ ଥିମ୍ ପରିବର୍ତ୍ତନ',
    theme_switch_to_dark: 'ଡାର୍କ ମୋଡ୍ ଚାଲୁ କରନ୍ତୁ',
    theme_switch_to_light: 'ଲାଇଟ୍ ମୋଡ୍ ଚାଲୁ କରନ୍ତୁ',
  },
}
