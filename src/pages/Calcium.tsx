import { ModulePage } from '../components/education/ModulePage';
import { AssayDiagram } from '../components/visualizations/AssayDiagram';
import { calciumConfig } from '../components/visualizations/assayConfigs';
import { ProtocolCard } from '../components/visualizations/ProtocolCard';
import { calciumContent } from '../data/content/calcium';
import { topicById } from '../data/topics';

export default function Calcium() {
  return (
    <ModulePage
      topic={topicById('kaltsii')}
      content={calciumContent}
      visualization={
        <>
          <AssayDiagram cfg={calciumConfig} />
          <ProtocolCard id="kaltsii" />
        </>
      }
    />
  );
}
