"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const SIZE_ROWS = [
  { size: "PP", bust: 82, waist: 62, hip: 88 },
  { size: "P", bust: 86, waist: 66, hip: 92 },
  { size: "M", bust: 90, waist: 70, hip: 96 },
  { size: "G", bust: 94, waist: 74, hip: 100 },
  { size: "GG", bust: 98, waist: 78, hip: 104 },
];

export default function SizeGuideModal() {
  return (
    <Dialog>
      <DialogTrigger
        className="relative w-fit text-[13px] font-semibold leading-[1.3] text-[var(--color-cta)] after:absolute after:bottom-0 after:left-0 after:h-px after:w-full after:origin-left after:scale-x-0 after:bg-[var(--color-cta)] after:transition-transform after:duration-300 hover:after:scale-x-100 motion-reduce:after:hidden"
      >
        Guia de medidas
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-serif text-[22px] font-semibold leading-[1.2]">
            Guia de medidas
          </DialogTitle>
        </DialogHeader>
        <table className="w-full border-collapse text-left text-[13px] leading-[1.3]">
          <thead>
            <tr className="border-b border-border">
              <th className="py-2 pr-2 font-semibold">Tamanho</th>
              <th className="py-2 pr-2 font-semibold">Busto</th>
              <th className="py-2 pr-2 font-semibold">Cintura</th>
              <th className="py-2 font-semibold">Quadril</th>
            </tr>
          </thead>
          <tbody>
            {SIZE_ROWS.map((row) => (
              <tr key={row.size} className="border-b border-border last:border-0">
                <td className="py-2 pr-2 font-semibold">{row.size}</td>
                <td className="py-2 pr-2 text-muted-foreground">{row.bust} cm</td>
                <td className="py-2 pr-2 text-muted-foreground">{row.waist} cm</td>
                <td className="py-2 text-muted-foreground">{row.hip} cm</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-[13px] leading-[1.3] text-muted-foreground">
          Medidas de referência. Podem variar conforme o modelo da peça.
        </p>
      </DialogContent>
    </Dialog>
  );
}
