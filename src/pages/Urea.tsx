import { ModulePage } from '../components/education/ModulePage';
import { AssayDiagram } from '../components/visualizations/AssayDiagram';
import { ureaConfig } from '../components/visualizations/assayConfigs';
import { ProtocolCard } from '../components/visualizations/ProtocolCard';
import { ureaContent } from '../data/content/urea';
import { topicById } from '../data/topics';

export default function Urea() {
  return (
    <ModulePage
      topic={topicById('ureya')}
      content={ureaContent}
      visualization={
        <>
          <AssayDiagram cfg={ureaConfig} />
          <ProtocolCard id="ureya" />
        </>
      }
    />
  );
}
