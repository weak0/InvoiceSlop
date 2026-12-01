import { useEffect } from 'react';
import { TopNavbar } from './components/layout/TopNavbar';
import { StatusBanner } from './components/ui/StatusBanner';
import { KsefCostsView } from './features/expenses/KsefCostsView';
import { InvoiceHistoryView } from './features/invoice-history/InvoiceHistoryView';
import { KsefDateCheckModal } from './features/invoicing/components/KsefDateCheckModal';
import { KsefSuccessModal } from './features/invoicing/components/KsefSuccessModal';
import { InvoiceEditorView } from './features/invoicing/InvoiceEditorView';
import { useInvoiceActions } from './features/invoicing/useInvoiceActions';
import { SettingsView } from './features/settings/SettingsView';
import { useAppStore } from './store/useAppStore';

export function App() {
  const activeTab = useAppStore((s) => s.activeTab);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const sellerSettings = useAppStore((s) => s.sellerSettings);
  const savedInvoicesCount = useAppStore((s) => s.savedInvoices.length);
  const receivedCostInvoicesCount = useAppStore((s) => s.receivedCostInvoices.length);
  const draftInvoice = useAppStore((s) => s.draftInvoice);
  const setDraftInvoice = useAppStore((s) => s.setDraftInvoice);
  const banner = useAppStore((s) => s.banner);
  const clearBanner = useAppStore((s) => s.clearBanner);
  const initialize = useAppStore((s) => s.initialize);

  const actions = useInvoiceActions();

  useEffect(() => {
    initialize();
  }, [initialize]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-100">
      <TopNavbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        savedInvoicesCount={savedInvoicesCount}
        receivedCostInvoicesCount={receivedCostInvoicesCount}
        pdfLoading={actions.pdfLoading}
        onNewInvoice={actions.handleNewInvoice}
        onExportPdf={actions.handleExportPdf}
      />

      <main className="flex-1 max-w-[1600px] w-full mx-auto px-6 py-6">
        {banner && <StatusBanner banner={banner} onClose={clearBanner} />}

        {activeTab === 'settings' && <SettingsView />}
        {activeTab === 'costs' && <KsefCostsView />}
        {activeTab === 'history' && (
          <InvoiceHistoryView onDuplicate={actions.handleDuplicateInvoice} />
        )}
        {activeTab === 'invoice' && (
          <InvoiceEditorView
            nipLoading={actions.nipLoading}
            pdfLoading={actions.pdfLoading}
            ksefLoading={actions.ksefLoading}
            ksefLogs={actions.ksefLogs}
            onIssueDateChange={actions.handleIssueDateChange}
            onAddItem={actions.handleAddItem}
            onRemoveItem={actions.handleRemoveItem}
            onUpdateItem={actions.handleUpdateItem}
            onFetchBuyerByNip={actions.handleFetchBuyerByNip}
            onSetWorkflowStatus={actions.handleSetWorkflowStatus}
            onExportPdf={actions.handleExportPdf}
            onExportPdfAndSendToAccounting={actions.handleExportPdfAndSendToAccounting}
            onExportKsefXml={actions.handleExportKsefXml}
            onInitiateSendToKsef={actions.handleInitiateSendToKsef}
            onOpenKsefSuccessModal={actions.setKsefSuccessModal}
          />
        )}
      </main>

      {actions.showKsefDateCheckModal && (
        <KsefDateCheckModal
          invoice={draftInvoice}
          ksefEnvironment={sellerSettings.ksefEnvironment}
          ksefLoading={actions.ksefLoading}
          onChangeIssueDate={actions.handleIssueDateChange}
          onChangeSaleDate={(saleDate) =>
            setDraftInvoice((prev) => ({ ...prev, saleDate }))
          }
          onCancel={() => actions.setShowKsefDateCheckModal(false)}
          onConfirm={actions.handleConfirmSendToKsef}
        />
      )}

      {actions.ksefSuccessModal && (
        <KsefSuccessModal
          data={actions.ksefSuccessModal}
          onClose={() => actions.setKsefSuccessModal(null)}
        />
      )}
    </div>
  );
}

export default App;
