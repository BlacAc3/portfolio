/** What marks an action: three red lights, or a cut seal. */
const Mark = () => (
  <span className="mark" aria-hidden="true">
    <span className="mark-lights">
      <i />
      <i />
      <i />
    </span>
    <svg className="mark-seal" viewBox="0 0 24 24">
      <path d="M2.6 2.2 21 2.7l.6 18.5-18.9.4z" fill="var(--seal)" />
      <path d="M6 17.6A8.4 8.4 0 0 1 17.9 6.2M10.2 18a5 5 0 0 1 7.7-6.6" fill="none" stroke="var(--cut, #f7f8f1)" strokeWidth="1.9" />
      <circle cx="16.4" cy="16.6" r="1.9" fill="var(--cut, #f7f8f1)" />
    </svg>
  </span>
);

export default Mark;
