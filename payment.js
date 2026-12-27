// Payment methods. Edit this file, commit it, and the site uses the new values.
//   number: leave '' to use the number saved in /dashboard. A number written here wins.
//   on:     false hides the method.
// To add a method, copy a line and give it a new short id (small letters only).
export default {
  bkash:  { name: 'bKash',  number: '01537306309', on: true, color: '#e2136e', dial: '*247#' },
  nagad:  { name: 'Nagad',  number: '01637306309', on: true, color: '#e8590c', dial: '*167#' },
  rocket: { name: 'Rocket', number: '01537306309-6', on: true, color: '#8c3494', dial: '*322#' },
  upay:   { name: 'Upay',   number: '', on: true, color: '#0b5cab', dial: '*268#' },
};
