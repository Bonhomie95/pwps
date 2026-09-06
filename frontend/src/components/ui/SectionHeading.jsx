export default function SectionHeading({ eyebrow, title, description, align = 'left', className = '' }) {
  const centered = align === 'center'

  return (
    <div className={`${centered ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'} ${className}`}>
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h2 className="display mt-3 text-4xl md:text-5xl">{title}</h2>
      <span className={`gold-line ${centered ? 'mx-auto' : ''}`} />
      {description && <p className="mt-4 text-[15px] leading-relaxed text-subtle">{description}</p>}
    </div>
  )
}
