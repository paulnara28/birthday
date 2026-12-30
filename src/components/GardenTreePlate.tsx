import { SakuraTree3D, type SakuraNodeInfo } from './SakuraTree3D';

interface GardenTreePlateProps {
  recipientName?: string;
  age?: number;
  birthDateLabel?: string;
  celebrationDateLabel?: string;
  closingQuote?: string;
}

export function GardenTreePlate(_props: GardenTreePlateProps) {
  const handleSelectNode = (node: SakuraNodeInfo) => {
    const target = document.querySelector(node.href);
    if (target) {
      window.setTimeout(() => {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 360);
    }
  };

  return (
    <div className="relative flex w-full items-center justify-center">
      <SakuraTree3D onHoverNode={() => {}} onSelectNode={handleSelectNode} />
    </div>
  );
}
