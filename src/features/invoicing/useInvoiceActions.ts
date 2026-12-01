import { useState } from 'react';
import {
  applyIssueDateChange,
  canSendInvoiceToKsef,
  createInvoiceItem,
  transitionWorkflowStatus,
} from '../../../core/modules/invoicing/domain/invoiceFactory';
import { generateInvoicePdfHtml } from '../../../core/modules/invoicing/domain/invoicePdfTemplate';
import { generateKsefFa3Xml } from '../../../core/modules/invoicing/domain/ksefXmlGenerator';
import type {
  BuyerData,
  InvoiceDocument,
  InvoiceItem,
  InvoiceWorkflowStatus,
} from '../../../shared/types';
import { platformApi } from '../../platform/api';
import { useAppStore } from '../../store/useAppStore';

export interface KsefSuccessModalData {
  ksefNumber: string;
  invoiceReferenceNumber?: string;
  sessionReferenceNumber?: string;
  environment: string;
  invoiceNumber: string;
}

export function useInvoiceActions() {
  const invoice = useAppStore((s) => s.draftInvoice);
  const sellerSettings = useAppStore((s) => s.sellerSettings);
  const setDraftInvoice = useAppStore((s) => s.setDraftInvoice);
  const upsertInvoice = useAppStore((s) => s.upsertInvoice);
  const saveBuyer = useAppStore((s) => s.saveBuyer);
  const setBanner = useAppStore((s) => s.setBanner);
  const resetDraftInvoice = useAppStore((s) => s.resetDraftInvoice);
  const duplicateInvoiceToDraft = useAppStore((s) => s.duplicateInvoiceToDraft);

  const [nipLoading, setNipLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [ksefLoading, setKsefLoading] = useState(false);
  const [ksefLogs, setKsefLogs] = useState<string[]>([]);
  const [showKsefDateCheckModal, setShowKsefDateCheckModal] = useState(false);
  const [ksefSuccessModal, setKsefSuccessModal] = useState<KsefSuccessModalData | null>(
    null
  );

  const handleNewInvoice = () => {
    setKsefLogs([]);
    resetDraftInvoice();
  };

  const handleDuplicateInvoice = (sourceInv: InvoiceDocument) => {
    setKsefLogs([]);
    duplicateInvoiceToDraft(sourceInv);
  };

  const handleIssueDateChange = (newIssueDate: string) => {
    setDraftInvoice((prev) => applyIssueDateChange(prev, newIssueDate));
  };

  const handleAddItem = () => {
    const newItem = createInvoiceItem(
      invoice.issueDate,
      sellerSettings.defaultHourlyRate ?? 150
    );
    setDraftInvoice((prev) => ({
      ...prev,
      items: [...prev.items, newItem],
    }));
  };

  const handleRemoveItem = (id: string) => {
    setDraftInvoice((prev) => {
      if (prev.items.length <= 1) return prev;
      return {
        ...prev,
        items: prev.items.filter((i) => i.id !== id),
      };
    });
  };

  const handleUpdateItem = (
    id: string,
    field: keyof InvoiceItem,
    value: string | number
  ) => {
    setDraftInvoice((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === id ? { ...item, [field]: value } : item
      ),
    }));
  };

  const handleFetchBuyerByNip = async () => {
    setBanner(null);
    setNipLoading(true);
    try {
      const currentBuyerNip = useAppStore.getState().draftInvoice.buyer.nip;
      const res = await platformApi.lookupNip(currentBuyerNip);
      if (res.ok && res.data) {
        const fetchedBuyer: BuyerData = {
          name: res.data.name || '',
          nip: res.data.nip || currentBuyerNip,
          address: res.data.address || '',
          postalCode: res.data.postalCode || '',
          city: res.data.city || '',
        };
        setDraftInvoice((prev) => ({ ...prev, buyer: fetchedBuyer }));
        await saveBuyer(fetchedBuyer);
        setBanner({
          type: 'success',
          text: `Pobrano dane nabywcy: ${fetchedBuyer.name} (${res.data.source})`,
        });
      } else {
        setBanner({
          type: 'error',
          text: res.error || 'Nie znaleziono danych dla podanego numeru NIP.',
        });
      }
    } finally {
      setNipLoading(false);
    }
  };

  const handleSetWorkflowStatus = async (nextStatus: InvoiceWorkflowStatus) => {
    const latest = useAppStore.getState().draftInvoice;
    const updated = transitionWorkflowStatus(latest, nextStatus);
    setDraftInvoice(updated);
    await upsertInvoice(updated);

    if (nextStatus === 'in_accounting_review') {
      setBanner({
        type: 'info',
        text: 'Faktura oznaczona jako „Przekazana do księgowości”. Po weryfikacji kliknij „Zaakceptuj po księgowości (odblokuj KSeF)”.',
      });
    } else if (nextStatus === 'approved_for_ksef') {
      setBanner({
        type: 'success',
        text: 'Faktura zaakceptowana przez księgowość! Możesz ją teraz wysłać do KSeF v2.',
      });
    }
  };

  const handleExportPdf = async () => {
    setBanner(null);
    setPdfLoading(true);
    try {
      const latest = useAppStore.getState().draftInvoice;
      const html = generateInvoicePdfHtml(latest);
      const safeFileName = `Faktura_${latest.invoiceNumber.replace(
        /[^a-zA-Z0-9_-]/g,
        '_'
      )}.pdf`;

      await upsertInvoice(latest);

      const res = await platformApi.exportPdf({
        html,
        defaultFileName: safeFileName,
      });
      if (res.ok && res.filePath) {
        setBanner({
          type: 'success',
          text: `Faktura została zapisana jako plik PDF: ${res.filePath}`,
        });
      } else if (!res.canceled && res.error) {
        setBanner({
          type: 'error',
          text: res.error,
        });
      }
    } finally {
      setPdfLoading(false);
    }
  };

  const handleExportPdfAndSendToAccounting = async () => {
    await handleExportPdf();
    await handleSetWorkflowStatus('in_accounting_review');
  };

  const handleExportKsefXml = async () => {
    const latest = useAppStore.getState().draftInvoice;
    const xml = generateKsefFa3Xml(latest);
    const safeFileName = `Faktura_KSeF_FA3_${latest.invoiceNumber.replace(
      /[^a-zA-Z0-9_-]/g,
      '_'
    )}.xml`;

    const res = await platformApi.exportKsefXml({
      xml,
      defaultFileName: safeFileName,
    });
    if (res.ok && res.filePath) {
      setBanner({
        type: 'success',
        text: `Zapisano plik XML zgodny z KSeF FA(3): ${res.filePath}`,
      });
    }
  };

  const handleInitiateSendToKsef = () => {
    setBanner(null);
    const latest = useAppStore.getState().draftInvoice;
    const settings = useAppStore.getState().sellerSettings;
    const check = canSendInvoiceToKsef(latest, settings);
    if (!check.ok) {
      setBanner({ type: 'error', text: check.error });
      return;
    }
    setShowKsefDateCheckModal(true);
  };

  const handleConfirmSendToKsef = async () => {
    setShowKsefDateCheckModal(false);
    setBanner(null);
    setKsefLogs([]);

    const latest = useAppStore.getState().draftInvoice;
    const settings = useAppStore.getState().sellerSettings;
    const check = canSendInvoiceToKsef(latest, settings);
    if (!check.ok) {
      setBanner({ type: 'error', text: check.error });
      return;
    }

    setKsefLoading(true);
    try {
      const xml = generateKsefFa3Xml(latest);
      const res = await platformApi.sendToKsef({
        xml,
        nip: latest.seller.nip || settings.nip,
        ksefToken: settings.ksefToken,
        environment: settings.ksefEnvironment || 'test',
      });

      if (res.logs) {
        setKsefLogs(res.logs);
      }

      if (res.ok) {
        const assignedId = res.ksefNumber || res.invoiceReferenceNumber || '';
        const updated: InvoiceDocument = {
          ...latest,
          workflowStatus: 'sent_to_ksef',
          ksef: {
            environment: settings.ksefEnvironment || 'test',
            sessionReferenceNumber: res.sessionReferenceNumber,
            invoiceReferenceNumber: res.invoiceReferenceNumber,
            ksefNumber: assignedId,
            sentAt: new Date().toISOString(),
            statusDescription: res.statusDescription,
          },
        };
        setDraftInvoice(updated);
        await upsertInvoice(updated);
        setKsefSuccessModal({
          ksefNumber: assignedId,
          invoiceReferenceNumber: res.invoiceReferenceNumber,
          sessionReferenceNumber: res.sessionReferenceNumber,
          environment: (settings.ksefEnvironment || 'test').toUpperCase(),
          invoiceNumber: latest.invoiceNumber,
        });
        setBanner({
          type: 'success',
          text: res.ksefNumber
            ? `Faktura wysłana do KSeF! Nadany numer KSeF: ${res.ksefNumber}`
            : `Faktura wysłana do KSeF! Numer referencyjny: ${res.invoiceReferenceNumber}`,
        });
      } else {
        setBanner({
          type: 'error',
          text: res.error || 'Błąd podczas wysyłki faktury do KSeF API v2.',
        });
      }
    } finally {
      setKsefLoading(false);
    }
  };

  return {
    nipLoading,
    pdfLoading,
    ksefLoading,
    ksefLogs,
    showKsefDateCheckModal,
    setShowKsefDateCheckModal,
    ksefSuccessModal,
    setKsefSuccessModal,
    handleNewInvoice,
    handleDuplicateInvoice,
    handleIssueDateChange,
    handleAddItem,
    handleRemoveItem,
    handleUpdateItem,
    handleFetchBuyerByNip,
    handleSetWorkflowStatus,
    handleExportPdf,
    handleExportPdfAndSendToAccounting,
    handleExportKsefXml,
    handleInitiateSendToKsef,
    handleConfirmSendToKsef,
  };
}
