import { useState } from 'react'
import { FAQS } from '@/data/faq'
import { Sheet } from './Modals'

/**
 * Link "Ver preguntas frecuentes" al final de la página, antes del pie (pedido de Denise): solo texto
 * subrayado, sin recuadro. Abre el panel con las preguntas.
 */
export function FaqLink({ onOpen }: { onOpen: () => void }) {
  return (
    <div className="wrap flex justify-center py-[clamp(28px,4vw,40px)]">
      <button
        type="button"
        onClick={onOpen}
        className="cursor-pointer border-0 bg-transparent p-0 text-[17px] font-semibold text-ink underline decoration-1 underline-offset-4 hover:text-terra"
      >
        Ver preguntas frecuentes
      </button>
    </div>
  )
}

/** Panel con las preguntas frecuentes, una debajo de la otra; cada una se abre con el "+". */
export function FaqModal({ sm, onClose }: { sm: boolean; onClose: () => void }) {
  const [open, setOpen] = useState<Set<number>>(() => new Set())
  const toggle = (i: number) =>
    setOpen((prev) => {
      const next = new Set(prev)
      if (next.has(i)) next.delete(i)
      else next.add(i)
      return next
    })

  return (
    <Sheet
      sm={sm}
      label="Preguntas frecuentes"
      width={680}
      backdrop="rgba(43,22,11,.55)"
      blur={4}
      onClose={onClose}
      className="bg-cream shadow-[0_30px_80px_rgba(43,22,11,.35)]"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-4 bg-terra px-[26px] py-[22px] text-white">
        <span className="font-serif text-[26px] leading-[1.1] font-bold">Preguntas frecuentes</span>
        <button
          type="button"
          onClick={onClose}
          className="flex-none rounded-full border-0 bg-white/[.18] px-3.5 py-[7px] text-[13px] font-semibold text-white hover:bg-white/30"
        >
          Cerrar ✕
        </button>
      </div>
      <ul className="m-0 list-none px-[22px] pt-2 pb-8">
        {FAQS.map((f, i) => {
          const isOpen = open.has(i)
          return (
            <li key={f.question} className="border-b border-line">
              <h3 className="m-0">
                <button
                  type="button"
                  id={`faq-q-${i}`}
                  aria-expanded={isOpen}
                  aria-controls={`faq-a-${i}`}
                  onClick={() => toggle(i)}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 border-0 bg-transparent py-[18px] text-left text-base font-bold text-ink hover:text-terra"
                >
                  <span>{f.question}</span>
                  <span
                    aria-hidden="true"
                    className="grid h-7 w-7 flex-none place-items-center rounded-full bg-[#FBE6D4] text-lg leading-none text-terra transition-transform duration-200"
                    style={{ transform: isOpen ? 'rotate(45deg)' : 'none' }}
                  >
                    +
                  </span>
                </button>
              </h3>
              <div
                id={`faq-a-${i}`}
                role="region"
                aria-labelledby={`faq-q-${i}`}
                hidden={!isOpen}
                className="pb-5"
              >
                <p className="m-0 max-w-[60ch] text-[15px] leading-[1.6] text-muted-1">{f.answer}</p>
                {f.link && (
                  <a
                    href={f.link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2.5 inline-block text-[15px] font-semibold text-terra underline underline-offset-4 hover:text-terra-dark"
                  >
                    {f.link.label} ↗
                  </a>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </Sheet>
  )
}
