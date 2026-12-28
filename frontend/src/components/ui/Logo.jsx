// src/components/ui/Logo.jsx
import logo from '../../assets/logo.webp'

/** The studio's logo, in cream for the site's dark backgrounds. */
export default function Logo({ className }) {
  return (
    <img src={logo} alt="Prince White Studios" width="760" height="181" className={`w-auto ${className}`} />
  )
}
