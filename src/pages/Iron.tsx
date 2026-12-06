import { ModulePage } from '../components/education/ModulePage';
import { AssayDiagram } from '../components/visualizations/AssayDiagram';
import { ironConfig } from '../components/visualizations/assayConfigs';
import { ProtocolCard } from '../components/visualizations/ProtocolCard';
import { ironContent } from '../data/content/iron';
import { topicById } from '../data/topics';

export default function Iron() {
  return (
    <ModulePage
      topic={topicById('zhelyazo')}
      content={ironContent}
      visualization={
        <>
          <AssayDiagram cfg={ironConfig} />
          <ProtocolCard id="zhelyazo" />
        </>
      }
    />
  );
}
