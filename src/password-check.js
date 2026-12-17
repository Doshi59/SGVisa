// Local form guidance only. The server's password policy remains authoritative.
export function checkNewPassword(password, email) {
  const folded=password.normalize('NFKC').toLowerCase();
  const account=(email || '').split('@')[0].toLowerCase();
  if([...password].length<12 || password.length>128 || !password.trim() ||
    /^(.{1,6})\1+$/su.test(folded) || /^(password|passw0rd|qwerty|letmein|welcome|admin|shikshaguide|1234567890)[\d\W_]*$/u.test(folded) ||
    (account.length>=5 && folded.includes(account))) {
    throw Error('Choose a unique password of 12–128 characters. Avoid your email name, common passwords and repeated patterns.');
  }
}
