import { ModulePage } from '../components/education/ModulePage';
import { AssayDiagram } from '../components/visualizations/AssayDiagram';
import { uricAcidConfig } from '../components/visualizations/assayConfigs';
import { ProtocolCard } from '../components/visualizations/ProtocolCard';
import { uricAcidContent } from '../data/content/uricAcid';
import { topicById } from '../data/topics';

export default function UricAcid() {
  return (
    <ModulePage
      topic={topicById('pikochna-kiselina')}
      content={uricAcidContent}
      visualization={
        <>
          <AssayDiagram cfg={uricAcidConfig} />
          <ProtocolCard id="pikochna-kiselina" />
        </>
      }
    />
  );
}
