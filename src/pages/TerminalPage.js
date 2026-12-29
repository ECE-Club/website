import React from 'react';
import Page from '../components/Page';
import { TraceItem } from '../components/Trace';
import Shell from '../components/Shell';

function TerminalPage() {
  return (
    <Page title="Terminal" intro="The website by command line. Start with help, or cat README.txt."
      description="Read the ECE Club website with Linux commands, and edit files with vim.">
      <TraceItem wide><Shell autoFocus height="max(360px, calc(100vh - 460px))" /></TraceItem>
    </Page>
  );
}

export default TerminalPage;
