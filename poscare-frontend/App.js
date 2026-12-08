import React, { useState, useEffect, useMemo } from "react";
import {
  View, Text as NativeText, ScrollView, TouchableOpacity, TextInput, Image,
  StatusBar, Modal, ActivityIndicator, StyleSheet
} from "react-native";
import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";

const API_BASE = "http://localhost:5000/api";

const COLORS = {
  bg: "#F4F6F9", white: "#FFFFFF", ink: "#0F172A", muted: "#64748B",
  line: "#E2E8F0", blue: "#4263EB", blueSoft: "#EDF1FF", green: "#10B981",
  greenSoft: "#E6F7F0", orange: "#D98A27", orangeSoft: "#FFF4E4",
  purple: "#5B46E8", purpleSoft: "#F2EDFF", red: "#E03131", redSoft: "#FFF5F5",
  navy: "#0D1321", subtle: "#94A3B8", faint: "#CBD5E1",
  neutralBg: "#F8FAFC", timelineBg: "#F1F5F9"
};
const TYPOGRAPHY = {
  title: { fontSize: 24, fontWeight: "800", color: COLORS.ink, letterSpacing: -0.5 },
  section: { fontSize: 17, fontWeight: "700", color: COLORS.ink, marginBottom: 12 },
  cardTitle: { fontSize: 15, fontWeight: "700", color: COLORS.ink },
  body: { fontSize: 13, fontWeight: "500", color: COLORS.muted },
  small: { fontSize: 11, fontWeight: "600", color: COLORS.subtle },
  button: { fontSize: 14, fontWeight: "700", textAlign: "center", lineHeight: 18, flexShrink: 1 }
};

const TRANSLATIONS = {
  FR: {
    greeting: "Bonjour", home: "Accueil", repairs: "Réparations", terminals: "Terminaux", stats: "Statistiques",
    requests: "Demandes", settings: "Paramètres", logOut: "Se déconnecter", notifications: "Notifications", recentRepairs: "Réparations récentes",
    myAccount: "Mon compte", noRequests: "Aucune demande pour le moment.", openRepairs: "Voir les réparations",
    search: "Rechercher S/N, modèle, ID...", all: "Tout", active: "Actives", inRepair: "En réparation",
    toShip: "À expédier", repeat: "Déjà réparé", scan: "Scanner un code-barres",
    waitingReception: "En attente de la réception", waitingTechnician: "En attente du technicien",
    waitingPartner: "En attente du partenaire", waitingManager: "En attente du gestionnaire",
    waitingPartnerApproval: "En attente d’approbation du partenaire",
    quote: "Devis hors garantie", labor: "Coût de main-d’œuvre", confirmReceipt: "Confirmer la réception",
    mttr: "Temps moyen de réparation", failuresBatch: "Pannes par lot", totalRepairs: "Total réparations",
    topParts: "Pièces les plus remplacées", role: "Rôle", noRepairs: "Aucune réparation trouvée.",
    warranty: "Sous garantie", outWarranty: "Hors garantie", approve: "Approuver le devis",
    reject: "Refuser le devis", timeline: "Suivi de réparation", managerImport: "Importer un fichier Excel",
    receive: "Confirmer la réception", ship: "Expédier au partenaire", diagnose: "Démarrer le diagnostic",
    diagnosisNotes: "NOTES DE DIAGNOSTIC :", replacementParts: "PIÈCES À REMPLACER (LISTE STANDARD) :",
    startRepair: "Lancer la réparation", sendToQC: "Envoyer au contrôle qualité", qcPass: "Valider le contrôle qualité",
    qcFail: "Échec du contrôle qualité", returnForRepair: "Préparer le retour", noFault: "Aucun défaut / irréparable",
    closeShipment: "Clôturer l'expédition", finishReceipt: "Confirmer réception finale",
    waiting: "En attente", history: "Traçabilité & Historique", replacedParts: "Pièces remplacées",
    newRequest: "Nouvelle Demande (Multi-TPE)", requestProblems: "PROBLÈME (LISTE STANDARD) :", openActions: "Ouvrir le dossier et les actions",
    underWarrantyNote: "Terminal Sous Garantie : Réparation directe sans accord client.",
    outWarrantyNote: "Terminal Hors Garantie : Si des pièces sont nécessaires, demandez l'accord.",
    repeatAlert: "Ce numéro de série a déjà eu une visite précédente.",
    login: "Se connecter", register: "S'inscrire", email: "EMAIL", password: "MOT DE PASSE",
    fullName: "NOM COMPLET", chooseRole: "RÔLE", partnerName: "NOM DU PARTENAIRE",
    switchToRegister: "Pas encore de compte ? S'inscrire", switchToLogin: "Déjà inscrit ? Se connecter",
    quickLogin: "ACCÈS RAPIDE (DÉMO PAR RÔLE)", serial: "Numéro de série",
    cameraPermission: "Autoriser l'accès à la caméra pour scanner le terminal.",
    choosePhoto: "Ajouter une photo", requestForm: "Nouvelle Demande (Multi-TPE)",
    addTerminal: "Ajouter un autre terminal à cette demande", sendRequest: "Envoyer la demande",
    terminal: "Terminal", warrantyEnd: "Fin de garantie", partner: "Partenaire", batch: "Lot",
    visits: "Visites", problem: "Problème", importReport: "Rapport d'import",
    daysRemaining: "jours restants", daysExpired: "jours depuis expiration",
    hoursAbbrev: "h",
    activeRepairs: "Réparations actives", currentStep: "étape actuelle",
    newTerminal: "Nouveau terminal", useTerminal: "Utiliser ce terminal", model: "Modèle",
    purchaseDate: "Date d’achat (AAAA-MM-JJ)", quoteRequired: "Devis requis",
    forceOutWarranty: "Forcer hors garantie (casse / oxydation — devis requis)",
    unitPrice: "Prix unitaire", laborDH: "Main-d’œuvre (DH)", totalTTC: "Total TTC",
    viewDocument: "Voir le devis / reçu", sendQuote: "Envoyer le devis", markAllRead: "Tout lire",
    noNotifications: "Aucune notification.", quoteDocument: "Devis de réparation",
    shippingDocument: "Bon d’expédition", status: "Statut", date: "Date",
    terminalsWarrantyTitle: "Terminaux et garantie", searchSerialPlaceholder: "Rechercher par numéro de série (ex. SN-99001)…",
    backToTerminals: "Retour à la liste des terminaux", serialLabel: "N° de série", batchLabel: "Lot",
    partnerLabel: "Partenaire", purchaseDateLabel: "Date d’achat", warrantyEndLabel: "Fin de garantie",
    visitHistory: "Historique des visites", noTerminalRepairs: "Aucune réparation enregistrée pour ce terminal.",
    noTerminals: "Aucun terminal enregistré.", allTerminals: "Tous les terminaux",
    statusDistribution: "Répartition par statut", noPartsUsed: "Aucune pièce utilisée pour le moment.",
    noBatchData: "Aucune donnée de lot disponible.", photoAttached: "Photo jointe",
    declaredProblem: "Problème déclaré", diagnosisExample: "Ex. : carte mère oxydée, écran fissuré…",
    newRequestTitle: "Nouvelle demande (plusieurs terminaux)", terminalNumber: "Terminal n°{number}",
    serialPlaceholder: "Numéro de série (ex. SN-88500)", standardProblem: "Problème (liste standard)",
    photoProofPlaceholder: "Lien vers la photo / preuve (facultatif)", importDefective: "Terminaux défectueux",
    importFaultyTotal: "Total des terminaux en panne", importRepaired: "Terminaux réparés",
    reportRows: "Lignes", reportImported: "Importés", reportNewTerminals: "Nouveaux terminaux",
    reportRepeats: "Récurrences", reportNewProblems: "Nouveaux problèmes", reportNewParts: "Nouvelles pièces",
    reportSkipped: "Ignorés", quoteState: "État du devis", documentNumber: "Numéro du dossier",
    terminalSingular: "terminal", terminalPlural: "terminaux", terminalCount: "{count} {unit}", times: "fois", by: "Par",
    days: "jours", repairCases: "dossiers", enableCamera: "Activer la caméra",
    rolePartner: "Partenaire", roleReception: "Réception", roleTechnician: "Technicien", roleManager: "Gestionnaire",
    shipTerminal: "Expédier le terminal", confirmDelivery: "Confirmer la livraison",
    createQuote: "Créer le devis", saveDiagnosis: "Enregistrer le diagnostic", startDiagnosis: "Lancer le diagnostic",
    done: "terminé", actionDone: "terminée", receiptConfirmed: "Réception confirmée.", diagnosisStarted: "Diagnostic lancé.",
    repairStarted: "Réparation lancée.", quoteSubmittedToast: "Devis envoyé pour approbation.",
    quoteApprovedToast: "Devis approuvé. Réparation autorisée.", quoteRejectedToast: "Devis refusé.",
    qcSentToast: "Terminal envoyé au contrôle qualité.", qcPassedToast: "Contrôle qualité validé.",
    qcFailedToast: "Contrôle qualité non validé. Réparation à reprendre.", noFaultToast: "Aucun défaut signalé.",
    terminalReadyToast: "Terminal prêt à expédier.", terminalShippedToast: "Terminal expédié.",
    deliveryConfirmedToast: "Livraison confirmée.", diagnosisSavedToast: "Diagnostic enregistré.",
    requestUpdateSuccess: "Demande mise à jour.", transitionRejected: "Cette transition n’est pas autorisée.",
    serverConnectionError: "Impossible de joindre le serveur. Réessayez dans quelques secondes.",
    invalidCredentials: "Adresse e-mail ou mot de passe incorrect.", accountCreateError: "Impossible de créer le compte.",
    detailsLoadError: "Impossible de charger les détails.", updateFailed: "Échec de la mise à jour.",
    diagnosisSaveError: "Impossible d’enregistrer le diagnostic.", missingSerialError: "Saisissez au moins un numéro de série.",
    newTerminalRequiredError: "Pour un nouveau terminal, indiquez le modèle et la date d’achat.",
    requestSubmitError: "Impossible d’envoyer la demande.", terminalNotFound: "Terminal introuvable.",
    serverError: "Une erreur est survenue sur le serveur.", cameraPermissionDenied: "Accès caméra refusé. Saisissez le numéro de série.",
    cameraUnavailable: "Caméra indisponible. Saisissez le numéro de série.", photoSelectError: "Impossible de sélectionner la photo.",
    excelImportError: "Échec de l’importation Excel.", excelImportSuccess: "Import terminé : {imported} importés, {repeats} récurrences.",
    requestCreatedToast: "Demande créée : {requestId} · {count} {unit}.",
    repeatRequestToast: "Demande créée : {requestId} · {count} terminal(aux) déjà réparé(s).",
    notificationNewRequest: "Nouvelle demande partenaire", notificationReceived: "Terminal reçu à l’atelier",
    notificationQuotePending: "Devis en attente d’approbation", notificationQuoteApproved: "Devis approuvé",
    notificationReadyToShip: "Terminal prêt à expédier", notificationShipped: "Terminal expédié",
    notificationClosed: "Ticket clôturé", notificationGeneric: "Mise à jour de réparation",
    notificationNewRequestMessage: "Nouvelle demande de {partner} pour le terminal {serial}.",
    notificationReceivedMessage: "Le terminal {serial} est reçu à l’atelier et prêt pour le diagnostic.",
    notificationQuotePendingPartnerMessage: "Le devis du terminal {serial} attend votre validation : {total} DH.",
    notificationQuotePendingManagerMessage: "Le devis hors garantie du terminal {serial} a été transmis au partenaire pour validation : {total} DH.",
    notificationQuoteApprovedMessage: "Le devis pour {serial} est approuvé; la réparation peut commencer.",
    notificationReadyToShipMessage: "Le terminal {serial} est prêt à être expédié.",
    notificationShippedMessage: "Le terminal {serial} a été expédié. Confirmez sa réception.",
    notificationClosedMessage: "Le ticket {serial} a été clôturé par {partner}.",
    notificationGenericMessage: "Une mise à jour est disponible pour le terminal {serial}.",
    quotePending: "En attente", quoteApproved: "Approuvé", quoteRejected: "Refusé",
    appBrandSubtitle: "GESTION DES RÉPARATIONS TPE", statsImport: "Statistiques et import",
    repeatCount: "Déjà réparé {count} fois", repeatCountOne: "Déjà réparé une fois",
    repeatCountTwo: "Déjà réparé deux fois", close: "Fermer", notAvailable: "Non disponible",
    quoteStateLabel: "État du devis", unknownStatus: "Statut inconnu",
    requiredFields: "Tous les champs obligatoires doivent être renseignés.",
    invalidRole: "Le rôle sélectionné n’est pas valide.", partnerNameRequired: "Le nom du partenaire est obligatoire.",
    duplicateEmail: "Cette adresse e-mail est déjà utilisée.", authenticationRequired: "Authentification requise.",
    invalidSession: "La session n’est plus valide. Reconnectez-vous.", notificationUnauthorized: "Notifications non autorisées pour ce rôle.",
    partnerAccountMissing: "Aucun partenaire n’est associé à ce compte.", notificationNotFound: "Notification introuvable.",
    repairNotFound: "Réparation introuvable.", partnerOnly: "Seul un partenaire peut créer une demande.",
    quoteOwnerOnly: "Seul le partenaire propriétaire peut décider de ce devis.",
    requestNeedsTerminal: "Ajoutez au moins un terminal.", terminalOwnedElsewhere: "Ce terminal appartient à un autre partenaire.",
    repairWrongStep: "Le diagnostic ne peut pas être modifié à cette étape.", technicianOnly: "Cette action est réservée au technicien.",
    diagnosisRequired: "Saisissez le diagnostic avant de continuer.", invalidParts: "Une ou plusieurs pièces sélectionnées sont invalides.",
    forceWarrantyTechnicianOnly: "Le forçage hors garantie est réservé au devis du technicien.",
    warrantyQuoteApprovalRequired: "Un terminal hors garantie doit recevoir un devis approuvé.",
    quoteNotRequiredUnderWarranty: "Un terminal sous garantie ne nécessite pas de devis.",
    positiveLaborRequired: "Le coût de main-d’œuvre doit être positif ou nul.",
    finalReceiptNotAllowed: "La réception finale ne peut pas être confirmée.",
    receiptAlreadyConfirmed: "La réception a déjà été confirmée.", managerStatsOnly: "Les statistiques sont réservées au gestionnaire.",
    importRoleOnly: "L’import est réservé au gestionnaire et à la réception.",
    noFileUploaded: "Aucun fichier n’a été envoyé.", noWorksheet: "Le fichier ne contient aucune feuille."
  },
  EN: {
    greeting: "Good morning", home: "Home", repairs: "Repairs", terminals: "Terminals", stats: "Statistics",
    requests: "Requests", settings: "Settings", logOut: "Log out", notifications: "Notifications", recentRepairs: "Recent repairs",
    myAccount: "My account", noRequests: "No requests yet.", openRepairs: "View repairs",
    search: "Search serial, model, ID...", all: "All", active: "Active", inRepair: "In repair",
    toShip: "To ship", repeat: "Repaired before", scan: "Scan barcode",
    waitingReception: "Waiting on Reception", waitingTechnician: "Waiting on Technician",
    waitingPartner: "Waiting on Partner", waitingManager: "Waiting on Manager",
    waitingPartnerApproval: "Waiting on Partner",
    quote: "Out-of-warranty quote", labor: "Labor cost", confirmReceipt: "Confirm receipt",
    mttr: "Mean repair time", failuresBatch: "Failures per batch", totalRepairs: "Total repairs",
    topParts: "Most replaced parts", role: "Role", noRepairs: "No repairs found.",
    warranty: "Under warranty", outWarranty: "Out of warranty", approve: "Approve quote",
    reject: "Reject quote", timeline: "Repair timeline", managerImport: "Import Excel file",
    receive: "Confirm receipt", ship: "Ship to partner", diagnose: "Start diagnosis",
    diagnosisNotes: "DIAGNOSIS NOTES:", replacementParts: "REPLACEMENT PARTS:",
    startRepair: "Begin repair", sendToQC: "Send to QC", qcPass: "Pass QC",
    qcFail: "Fail QC", returnForRepair: "Prepare return", noFault: "No fault / scrap",
    closeShipment: "Close shipment", finishReceipt: "Confirm final receipt",
    waiting: "Waiting", history: "Activity history", replacedParts: "Replaced parts",
    newRequest: "New request (multiple terminals)", requestProblems: "PROBLEM:", openActions: "Open repair details and actions",
    underWarrantyNote: "Under warranty: repair can proceed without customer approval.",
    outWarrantyNote: "Out of warranty: get approval when parts are required.",
    repeatAlert: "This serial number has previous repair visits.",
    login: "Sign in", register: "Register", email: "EMAIL", password: "PASSWORD",
    fullName: "FULL NAME", chooseRole: "ROLE", partnerName: "PARTNER NAME",
    switchToRegister: "No account yet? Register", switchToLogin: "Already registered? Sign in",
    quickLogin: "QUICK DEMO LOGIN BY ROLE", serial: "Serial number",
    cameraPermission: "Allow camera access to scan the terminal.",
    choosePhoto: "Add a photo", requestForm: "New request (multiple terminals)",
    addTerminal: "Add another terminal to this request", sendRequest: "Send request",
    terminal: "Terminal", warrantyEnd: "Warranty end", partner: "Partner", batch: "Batch",
    visits: "Visits", problem: "Problem", importReport: "Import report",
    daysRemaining: "days remaining", daysExpired: "days expired",
    hoursAbbrev: "hr",
    activeRepairs: "Active repairs", currentStep: "current step",
    newTerminal: "New terminal", useTerminal: "Use this terminal", model: "Model",
    purchaseDate: "Purchase date (YYYY-MM-DD)", quoteRequired: "Quote required",
    forceOutWarranty: "Force out of warranty (damage / oxidation — quote required)",
    unitPrice: "Unit price", laborDH: "Labor (DH)", totalTTC: "Total incl. tax",
    viewDocument: "View quote / receipt", sendQuote: "Send quote", markAllRead: "Mark all read",
    noNotifications: "No notifications.", quoteDocument: "Repair quote",
    shippingDocument: "Shipping receipt", status: "Status", date: "Date",
    terminalsWarrantyTitle: "Terminals and warranty", searchSerialPlaceholder: "Search by serial number (e.g. SN-99001)…",
    backToTerminals: "Back to terminal list", serialLabel: "Serial number", batchLabel: "Batch",
    partnerLabel: "Partner", purchaseDateLabel: "Purchase date", warrantyEndLabel: "Warranty end",
    visitHistory: "Visit history", noTerminalRepairs: "No repairs recorded for this terminal.",
    noTerminals: "No terminals recorded.", allTerminals: "All terminals",
    statusDistribution: "Status breakdown", noPartsUsed: "No parts have been used yet.",
    noBatchData: "No batch data available.", photoAttached: "Photo attached",
    declaredProblem: "Reported problem", diagnosisExample: "e.g. oxidized motherboard, cracked screen…",
    newRequestTitle: "New request (multiple terminals)", terminalNumber: "Terminal #{number}",
    serialPlaceholder: "Serial number (e.g. SN-88500)", standardProblem: "Problem (standard list)",
    photoProofPlaceholder: "Photo / proof link (optional)", importDefective: "Defective terminals",
    importFaultyTotal: "Total faulty terminals", importRepaired: "Repaired terminals",
    reportRows: "Rows", reportImported: "Imported", reportNewTerminals: "New terminals",
    reportRepeats: "Repeat repairs", reportNewProblems: "New problems", reportNewParts: "New parts",
    reportSkipped: "Skipped", quoteState: "Quote status", documentNumber: "Repair number",
    terminalSingular: "terminal", terminalPlural: "terminals", terminalCount: "{count} {unit}", times: "times", by: "By",
    days: "days", repairCases: "cases", enableCamera: "Enable camera",
    rolePartner: "Partner", roleReception: "Reception", roleTechnician: "Technician", roleManager: "Manager",
    shipTerminal: "Ship terminal", confirmDelivery: "Confirm delivery",
    createQuote: "Create quote", saveDiagnosis: "Log diagnosis", startDiagnosis: "Start diagnosis",
    done: "done", actionDone: "completed", receiptConfirmed: "Receipt confirmed.", diagnosisStarted: "Diagnosis started.",
    repairStarted: "Repair started.", quoteSubmittedToast: "Quote submitted for approval.",
    quoteApprovedToast: "Quote approved. Repair is authorized.", quoteRejectedToast: "Quote rejected.",
    qcSentToast: "Terminal sent for quality control.", qcPassedToast: "Quality check passed.",
    qcFailedToast: "Quality check failed. Repair must resume.", noFaultToast: "No fault reported.",
    terminalReadyToast: "Terminal is ready to ship.", terminalShippedToast: "Terminal shipped.",
    deliveryConfirmedToast: "Delivery confirmed.", diagnosisSavedToast: "Diagnosis saved.",
    requestUpdateSuccess: "Request updated.", transitionRejected: "This transition is not allowed.",
    serverConnectionError: "Unable to reach the server. Please try again in a few seconds.",
    invalidCredentials: "Incorrect email or password.", accountCreateError: "Unable to create the account.",
    detailsLoadError: "Unable to load details.", updateFailed: "Update failed.",
    diagnosisSaveError: "Unable to save the diagnosis.", missingSerialError: "Enter at least one serial number.",
    newTerminalRequiredError: "Enter the model and purchase date for a new terminal.",
    requestSubmitError: "Unable to submit the request.", terminalNotFound: "Terminal not found.",
    serverError: "A server error occurred.", cameraPermissionDenied: "Camera access denied. Enter the serial number.",
    cameraUnavailable: "Camera unavailable. Enter the serial number.", photoSelectError: "Unable to select the photo.",
    excelImportError: "Excel import failed.", excelImportSuccess: "Import complete: {imported} imported, {repeats} repeats.",
    requestCreatedToast: "Request created: {requestId} · {count} {unit}.",
    repeatRequestToast: "Request created: {requestId} · {count} previously repaired terminal(s).",
    notificationNewRequest: "New partner request", notificationReceived: "Terminal received at workshop",
    notificationQuotePending: "Quote awaiting approval", notificationQuoteApproved: "Quote approved",
    notificationReadyToShip: "Terminal ready to ship", notificationShipped: "Terminal shipped",
    notificationClosed: "Ticket closed", notificationGeneric: "Repair update",
    notificationNewRequestMessage: "New request from {partner} for terminal {serial}.",
    notificationReceivedMessage: "Terminal {serial} has arrived at the workshop and is ready for diagnosis.",
    notificationQuotePendingPartnerMessage: "The quote for terminal {serial} is waiting for your approval: DH {total}.",
    notificationQuotePendingManagerMessage: "The out-of-warranty quote for terminal {serial} has been sent to its partner for approval: DH {total}.",
    notificationQuoteApprovedMessage: "The quote for {serial} is approved; repair can begin.",
    notificationReadyToShipMessage: "Terminal {serial} is ready to ship.",
    notificationShippedMessage: "Terminal {serial} has shipped. Confirm its delivery.",
    notificationClosedMessage: "Ticket {serial} was closed by {partner}.",
    notificationGenericMessage: "There is an update for terminal {serial}.",
    quotePending: "Pending", quoteApproved: "Approved", quoteRejected: "Rejected",
    appBrandSubtitle: "POS TERMINAL REPAIR MANAGEMENT", statsImport: "Statistics and import",
    repeatCount: "Previously repaired {count} times", repeatCountOne: "Repaired once",
    repeatCountTwo: "Repaired twice", close: "Close", notAvailable: "Not available",
    quoteStateLabel: "Quote status", unknownStatus: "Unknown status",
    requiredFields: "All required fields must be completed.",
    invalidRole: "The selected role is invalid.", partnerNameRequired: "A partner name is required.",
    duplicateEmail: "This email address is already in use.", authenticationRequired: "Authentication is required.",
    invalidSession: "Your session is no longer valid. Sign in again.", notificationUnauthorized: "Notifications are not available for this role.",
    partnerAccountMissing: "No partner is associated with this account.", notificationNotFound: "Notification not found.",
    repairNotFound: "Repair not found.", partnerOnly: "Only a partner can create a request.",
    quoteOwnerOnly: "Only the owning partner can decide this quote.",
    requestNeedsTerminal: "Add at least one terminal.", terminalOwnedElsewhere: "This terminal belongs to another partner.",
    repairWrongStep: "The diagnosis cannot be edited at this stage.", technicianOnly: "This action is restricted to technicians.",
    diagnosisRequired: "Enter a diagnosis before continuing.", invalidParts: "One or more selected parts are invalid.",
    forceWarrantyTechnicianOnly: "Only a technician can override warranty for a quote.",
    warrantyQuoteApprovalRequired: "An out-of-warranty terminal requires an approved quote.",
    quoteNotRequiredUnderWarranty: "An in-warranty terminal does not require a quote.",
    positiveLaborRequired: "Labor cost must be zero or a positive amount.",
    finalReceiptNotAllowed: "Final receipt cannot be confirmed.", receiptAlreadyConfirmed: "Receipt has already been confirmed.",
    managerStatsOnly: "Statistics are restricted to managers.", importRoleOnly: "Import is restricted to managers and reception.",
    noFileUploaded: "No file was uploaded.", noWorksheet: "The file does not contain a worksheet."
  },
  AR: {
    greeting: "صباح الخير", home: "الرئيسية", repairs: "الإصلاحات", terminals: "الأجهزة", stats: "الإحصائيات",
    requests: "الطلبات", settings: "الإعدادات", logOut: "تسجيل الخروج", notifications: "الإشعارات", recentRepairs: "الإصلاحات الأخيرة",
    myAccount: "حسابي", noRequests: "لا توجد طلبات حالياً.", openRepairs: "عرض الإصلاحات",
    search: "ابحث بالرقم أو الطراز...", all: "الكل", active: "نشطة", inRepair: "قيد الإصلاح",
    toShip: "جاهز للشحن", repeat: "تم إصلاحه سابقاً", scan: "مسح الباركود",
    waitingReception: "بانتظار الاستقبال", waitingTechnician: "بانتظار الفني",
    waitingPartner: "بانتظار الشريك", waitingManager: "بانتظار المدير",
    waitingPartnerApproval: "بانتظار موافقة الشريك",
    quote: "عرض سعر خارج الضمان", labor: "تكلفة العمل", confirmReceipt: "تأكيد الاستلام",
    mttr: "متوسط وقت الإصلاح", failuresBatch: "الأعطال حسب الدفعة", totalRepairs: "إجمالي الإصلاحات",
    topParts: "أكثر القطع استبدالاً", role: "الدور", noRepairs: "لم يتم العثور على إصلاحات.",
    warranty: "ضمن الضمان", outWarranty: "خارج الضمان", approve: "الموافقة على العرض",
    reject: "رفض العرض", timeline: "مراحل الإصلاح", managerImport: "استيراد ملف Excel",
    receive: "تأكيد الاستلام", ship: "الشحن إلى الشريك", diagnose: "بدء التشخيص",
    diagnosisNotes: "ملاحظات التشخيص:", replacementParts: "قطع الغيار:",
    startRepair: "بدء الإصلاح", sendToQC: "إرسال لفحص الجودة", qcPass: "اجتياز الفحص",
    qcFail: "فشل الفحص", returnForRepair: "إعداد للإرجاع", noFault: "لا يوجد عطل / تالف",
    closeShipment: "إغلاق الشحنة", finishReceipt: "تأكيد الاستلام النهائي",
    waiting: "بانتظار", history: "سجل النشاط", replacedParts: "القطع المستبدلة",
    newRequest: "طلب جديد (عدة أجهزة)", requestProblems: "المشكلة:", openActions: "فتح تفاصيل الإصلاح والإجراءات",
    underWarrantyNote: "ضمن الضمان: يمكن بدء الإصلاح دون موافقة العميل.",
    outWarrantyNote: "خارج الضمان: اطلب الموافقة عند الحاجة إلى قطع.",
    repeatAlert: "لهذا الرقم التسلسلي إصلاحات سابقة.",
    login: "تسجيل الدخول", register: "إنشاء حساب", email: "البريد الإلكتروني", password: "كلمة المرور",
    fullName: "الاسم الكامل", chooseRole: "الدور", partnerName: "اسم الشريك",
    switchToRegister: "ليس لديك حساب؟ سجل", switchToLogin: "لديك حساب؟ سجل الدخول",
    quickLogin: "دخول تجريبي سريع حسب الدور", serial: "الرقم التسلسلي",
    cameraPermission: "اسمح باستخدام الكاميرا لمسح الجهاز.",
    choosePhoto: "إضافة صورة", requestForm: "طلب جديد (عدة أجهزة)",
    addTerminal: "إضافة جهاز آخر إلى الطلب", sendRequest: "إرسال الطلب",
    terminal: "الجهاز", warrantyEnd: "انتهاء الضمان", partner: "الشريك", batch: "الدفعة",
    visits: "الزيارات", problem: "المشكلة", importReport: "تقرير الاستيراد",
    daysRemaining: "يوماً متبقياً", daysExpired: "يوماً منذ الانتهاء",
    hoursAbbrev: "ساعة",
    activeRepairs: "الإصلاحات النشطة", currentStep: "المرحلة الحالية",
    newTerminal: "جهاز جديد", useTerminal: "استخدام هذا الجهاز", model: "الطراز",
    purchaseDate: "تاريخ الشراء (YYYY-MM-DD)", quoteRequired: "عرض السعر مطلوب",
    forceOutWarranty: "اعتبار الجهاز خارج الضمان (كسر / أكسدة — يلزم عرض سعر)",
    unitPrice: "سعر الوحدة", laborDH: "أجرة العمل (درهم)", totalTTC: "الإجمالي شامل الضريبة",
    viewDocument: "عرض السعر / الإيصال", sendQuote: "إرسال عرض السعر", markAllRead: "قراءة الكل",
    noNotifications: "لا توجد إشعارات.", quoteDocument: "عرض إصلاح",
    shippingDocument: "إيصال الشحن", status: "الحالة", date: "التاريخ",
    terminalsWarrantyTitle: "الأجهزة والضمان", searchSerialPlaceholder: "ابحث بالرقم التسلسلي (مثال: SN-99001)…",
    backToTerminals: "العودة إلى قائمة الأجهزة", serialLabel: "الرقم التسلسلي", batchLabel: "الدفعة",
    partnerLabel: "الشريك", purchaseDateLabel: "تاريخ الشراء", warrantyEndLabel: "انتهاء الضمان",
    visitHistory: "سجل الزيارات", noTerminalRepairs: "لا توجد إصلاحات مسجلة لهذا الجهاز.",
    noTerminals: "لا توجد أجهزة مسجلة.", allTerminals: "جميع الأجهزة",
    statusDistribution: "توزيع الحالات", noPartsUsed: "لم تُستخدم أي قطع بعد.",
    noBatchData: "لا تتوفر بيانات للدفعة.", photoAttached: "الصورة مرفقة",
    declaredProblem: "العطل المبلغ عنه", diagnosisExample: "مثال: لوحة أم متأكسدة أو شاشة متشققة…",
    newRequestTitle: "طلب جديد (عدة أجهزة)", terminalNumber: "الجهاز رقم {number}",
    serialPlaceholder: "الرقم التسلسلي (مثال: SN-88500)", standardProblem: "العطل (القائمة المعتمدة)",
    photoProofPlaceholder: "رابط الصورة / الإثبات (اختياري)", importDefective: "الأجهزة المعطلة",
    importFaultyTotal: "إجمالي الأجهزة المعطلة", importRepaired: "الأجهزة التي تم إصلاحها",
    reportRows: "الصفوف", reportImported: "تم استيرادها", reportNewTerminals: "أجهزة جديدة",
    reportRepeats: "إصلاحات متكررة", reportNewProblems: "أعطال جديدة", reportNewParts: "قطع جديدة",
    reportSkipped: "تم تجاوزها", quoteState: "حالة عرض السعر", documentNumber: "رقم الإصلاح",
    terminalSingular: "جهاز", terminalPlural: "أجهزة", terminalCount: "{count} {unit}", times: "مرات", by: "بواسطة",
    days: "أيام", repairCases: "ملفات", enableCamera: "تفعيل الكاميرا",
    rolePartner: "الشريك", roleReception: "الاستقبال", roleTechnician: "الفني", roleManager: "المدير",
    shipTerminal: "شحن الجهاز", confirmDelivery: "تأكيد التسليم",
    createQuote: "إنشاء عرض سعر", saveDiagnosis: "حفظ التشخيص", startDiagnosis: "بدء التشخيص",
    done: "تم", actionDone: "تمت", receiptConfirmed: "تم تأكيد الاستلام.", diagnosisStarted: "بدأ التشخيص.",
    repairStarted: "بدأ الإصلاح.", quoteSubmittedToast: "تم إرسال عرض السعر للموافقة.",
    quoteApprovedToast: "تمت الموافقة على عرض السعر. الإصلاح مصرح به.", quoteRejectedToast: "تم رفض عرض السعر.",
    qcSentToast: "تم إرسال الجهاز لمراقبة الجودة.", qcPassedToast: "اجتاز الجهاز فحص الجودة.",
    qcFailedToast: "لم يجتز الجهاز فحص الجودة. يجب استئناف الإصلاح.", noFaultToast: "لم يتم العثور على عطل.",
    terminalReadyToast: "الجهاز جاهز للشحن.", terminalShippedToast: "تم شحن الجهاز.",
    deliveryConfirmedToast: "تم تأكيد التسليم.", diagnosisSavedToast: "تم حفظ التشخيص.",
    requestUpdateSuccess: "تم تحديث الطلب.", transitionRejected: "هذا الانتقال غير مسموح.",
    serverConnectionError: "تعذر الاتصال بالخادم. يرجى المحاولة بعد ثوانٍ.",
    invalidCredentials: "البريد الإلكتروني أو كلمة المرور غير صحيحة.", accountCreateError: "تعذر إنشاء الحساب.",
    detailsLoadError: "تعذر تحميل التفاصيل.", updateFailed: "تعذر تحديث الحالة.",
    diagnosisSaveError: "تعذر حفظ التشخيص.", missingSerialError: "أدخل رقماً تسلسلياً واحداً على الأقل.",
    newTerminalRequiredError: "أدخل الطراز وتاريخ الشراء للجهاز الجديد.",
    requestSubmitError: "تعذر إرسال الطلب.", terminalNotFound: "الجهاز غير موجود.",
    serverError: "حدث خطأ في الخادم.", cameraPermissionDenied: "تم رفض إذن الكاميرا. أدخل الرقم التسلسلي.",
    cameraUnavailable: "الكاميرا غير متاحة. أدخل الرقم التسلسلي.", photoSelectError: "تعذر اختيار الصورة.",
    excelImportError: "تعذر استيراد ملف Excel.", excelImportSuccess: "اكتمل الاستيراد: {imported} مستورد، {repeats} متكرر.",
    requestCreatedToast: "تم إنشاء الطلب: {requestId} · {count} {unit}.",
    repeatRequestToast: "تم إنشاء الطلب: {requestId} · إصلاحات سابقة لعدد {count} من الأجهزة.",
    notificationNewRequest: "طلب جديد من الشريك", notificationReceived: "استلام الجهاز في الورشة",
    notificationQuotePending: "عرض السعر بانتظار الموافقة", notificationQuoteApproved: "تمت الموافقة على عرض السعر",
    notificationReadyToShip: "الجهاز جاهز للشحن", notificationShipped: "تم شحن الجهاز",
    notificationClosed: "تم إغلاق التذكرة", notificationGeneric: "تحديث الإصلاح",
    notificationNewRequestMessage: "طلب جديد من {partner} للجهاز {serial}.",
    notificationReceivedMessage: "وصل الجهاز {serial} إلى الورشة وأصبح جاهزاً للتشخيص.",
    notificationQuotePendingPartnerMessage: "عرض السعر للجهاز {serial} بانتظار موافقتك: {total} درهم.",
    notificationQuotePendingManagerMessage: "تم إرسال عرض السعر خارج الضمان للجهاز {serial} إلى الشريك للموافقة: {total} درهم.",
    notificationQuoteApprovedMessage: "تمت الموافقة على عرض السعر للجهاز {serial} ويمكن بدء الإصلاح.",
    notificationReadyToShipMessage: "الجهاز {serial} جاهز للشحن.",
    notificationShippedMessage: "تم شحن الجهاز {serial}. يرجى تأكيد الاستلام.",
    notificationClosedMessage: "أغلق {partner} تذكرة الجهاز {serial}.",
    notificationGenericMessage: "يتوفر تحديث للجهاز {serial}.",
    quotePending: "قيد الانتظار", quoteApproved: "تمت الموافقة", quoteRejected: "مرفوض",
    appBrandSubtitle: "إدارة إصلاح أجهزة الدفع", statsImport: "الإحصائيات والاستيراد",
    repeatCount: "تم إصلاحه سابقاً {count} مرات", repeatCountOne: "تم إصلاحه سابقاً مرة واحدة",
    repeatCountTwo: "تم إصلاحه سابقاً مرتين", close: "إغلاق", notAvailable: "غير متاح",
    quoteStateLabel: "حالة عرض السعر", unknownStatus: "حالة غير معروفة",
    requiredFields: "يرجى تعبئة جميع الحقول المطلوبة.",
    invalidRole: "الدور المحدد غير صالح.", partnerNameRequired: "اسم الشريك مطلوب.",
    duplicateEmail: "عنوان البريد الإلكتروني مستخدم بالفعل.", authenticationRequired: "المصادقة مطلوبة.",
    invalidSession: "انتهت صلاحية الجلسة. يرجى تسجيل الدخول مجدداً.", notificationUnauthorized: "الإشعارات غير متاحة لهذا الدور.",
    partnerAccountMissing: "لا يوجد شريك مرتبط بهذا الحساب.", notificationNotFound: "الإشعار غير موجود.",
    repairNotFound: "الإصلاح غير موجود.", partnerOnly: "يمكن للشريك فقط إنشاء طلب.",
    quoteOwnerOnly: "يحق للشريك المالك فقط اتخاذ قرار بشأن عرض السعر.",
    requestNeedsTerminal: "أضف جهازاً واحداً على الأقل.", terminalOwnedElsewhere: "هذا الجهاز تابع لشريك آخر.",
    repairWrongStep: "لا يمكن تعديل التشخيص في هذه المرحلة.", technicianOnly: "هذا الإجراء مخصص للفنيين.",
    diagnosisRequired: "أدخل التشخيص قبل المتابعة.", invalidParts: "إحدى القطع المحددة أو أكثر غير صالحة.",
    forceWarrantyTechnicianOnly: "يقتصر تجاوز الضمان على عرض السعر الذي يقدمه الفني.",
    warrantyQuoteApprovalRequired: "يتطلب الجهاز خارج الضمان عرض سعر معتمداً.",
    quoteNotRequiredUnderWarranty: "لا يتطلب الجهاز المشمول بالضمان عرض سعر.",
    positiveLaborRequired: "يجب أن تكون كلفة العمل صفراً أو مبلغاً موجباً.",
    finalReceiptNotAllowed: "لا يمكن تأكيد الاستلام النهائي.", receiptAlreadyConfirmed: "تم تأكيد الاستلام بالفعل.",
    managerStatsOnly: "الإحصائيات مخصصة للمديرين.", importRoleOnly: "الاستيراد مخصص للمدير والاستقبال.",
    noFileUploaded: "لم يتم إرسال أي ملف.", noWorksheet: "لا يحتوي الملف على ورقة عمل."
  }
};

const STATUS_TRANSLATIONS = {
  FR: { Submitted: "Soumise", Received: "Reçue", Diagnosing: "En diagnostic", "Awaiting approval": "En attente d’approbation", Repairing: "En réparation", "QC check": "Contrôle qualité", "No fault / scrap": "Aucun défaut / à rebuter", "Ready to ship": "Prêt à expédier", Shipped: "Expédié", Closed: "Clôturé" },
  EN: { Submitted: "Submitted", Received: "Received", Diagnosing: "Diagnosing", "Awaiting approval": "Awaiting approval", Repairing: "Repairing", "QC check": "QC check", "No fault / scrap": "No fault / scrap", "Ready to ship": "Ready to ship", Shipped: "Shipped", Closed: "Closed" },
  AR: { Submitted: "مُقدَّم", Received: "مُستَلَم", Diagnosing: "قيد التشخيص", "Awaiting approval": "بانتظار الموافقة", Repairing: "قيد الإصلاح", "QC check": "فحص الجودة", "No fault / scrap": "لا يوجد عطل / خردة", "Ready to ship": "جاهز للشحن", Shipped: "تم الشحن", Closed: "مغلق" }
};
const ROLE_TRANSLATION_KEYS = {
  Partner: "rolePartner",
  Reception: "roleReception",
  Technician: "roleTechnician",
  Manager: "roleManager"
};
const CATALOG_TRANSLATIONS = {
  FR: {
    problems: {
      1: "Écran cassé / Tactile HS", 2: "Lecteur carte puce défectueux",
      3: "Problème batterie / Charge", 4: "Imprimante thermique bloquée",
      5: "Erreur système / Tamper"
    },
    parts: {
      1: "Écran LCD Feitian F20", 2: "Batterie Li-ion 2600mAh", 3: "Lecteur SmartCard",
      4: "Module Imprimante", 5: "Carte Mère F20", 6: "Clavier Numérique", 7: "Connecteur USB-C"
    }
  },
  EN: {
    problems: {
      1: "Cracked screen / touchscreen failure", 2: "Faulty smart-card reader",
      3: "Battery / charging issue", 4: "Thermal printer jam",
      5: "System error / tamper"
    },
    parts: {
      1: "Feitian F20 LCD screen", 2: "2600mAh Li-ion battery", 3: "Smart-card reader",
      4: "Printer module", 5: "F20 motherboard", 6: "Numeric keypad", 7: "USB-C connector"
    }
  },
  AR: {
    problems: {
      1: "شاشة مكسورة / عطل اللمس", 2: "عطل قارئ البطاقة الذكية",
      3: "مشكلة في البطارية / الشحن", 4: "انحشار الطابعة الحرارية",
      5: "خطأ في النظام / العبث بالجهاز"
    },
    parts: {
      1: "شاشة Feitian F20 LCD", 2: "بطارية ليثيوم أيون 2600mAh", 3: "قارئ البطاقة الذكية",
      4: "وحدة الطابعة", 5: "اللوحة الأم F20", 6: "لوحة المفاتيح الرقمية", 7: "موصل USB-C"
    }
  }
};
const LanguageContext = React.createContext("FR");
function Text({ style, ...props }) {
  const language = React.useContext(LanguageContext);
  return <NativeText {...props} style={[TYPOGRAPHY.body, language === "AR" && { writingDirection: "rtl", textAlign: "right" }, style]} />;
}
function LocalizedTextInput({ style, ...props }) {
  const language = React.useContext(LanguageContext);
  return <TextInput {...props} style={[language === "AR" && { writingDirection: "rtl", textAlign: "right" }, style]} />;
}

const WORKFLOW_STATUSES = [
  "Submitted", "Received", "Diagnosing", "Awaiting approval", "Repairing",
  "QC check", "No fault / scrap", "Ready to ship", "Shipped", "Closed"
];
const PRIMARY_WORKFLOW_STATUSES = [
  "Submitted", "Received", "Diagnosing", "Repairing",
  "QC check", "Ready to ship", "Shipped", "Closed"
];
const WORKFLOW_ICONS = {
  Submitted: "paper-plane-outline",
  Received: "archive-outline",
  Diagnosing: "search-outline",
  "Awaiting approval": "hourglass-outline",
  Repairing: "construct-outline",
  "QC check": "shield-checkmark-outline",
  "No fault / scrap": "alert-circle-outline",
  "Ready to ship": "cube-outline",
  Shipped: "car-outline",
  Closed: "checkmark-circle-outline"
};
const WORKFLOW_OWNERS = {
  Submitted: "Partner",
  Received: "Reception",
  Diagnosing: "Technician",
  "Awaiting approval": "Partner",
  Repairing: "Technician",
  "QC check": "Technician",
  "No fault / scrap": "Technician",
  "Ready to ship": "Reception",
  Shipped: "Partner",
  Closed: "Partner"
};
const WORKFLOW_WAITING_ON = {
  Submitted: "Reception",
  Received: "Technician",
  Diagnosing: "Technician",
  "Awaiting approval": "Partner",
  Repairing: "Technician",
  "QC check": "Technician",
  "No fault / scrap": "Technician",
  "Ready to ship": "Reception",
  Shipped: "Partner",
  Closed: "Partner"
};
const canActForRole = (role, status, repair, partnerId) => {
  if (status === "Submitted" || status === "Ready to ship") return role === "Reception";
  if (["Received", "Diagnosing", "Repairing", "QC check", "No fault / scrap"].includes(status)) return role === "Technician";
  if (status === "Awaiting approval") {
    return String(role || "").toLowerCase() === "partner" &&
      partnerId != null && String(partnerId) === String(repair && repair.partner_id || "");
  }
  if (status === "Shipped") return role === "Partner";
  if (status === "Closed") return false;
  return false;
};

export default function App() {
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState("partner@poscare.ma");
  const [password, setPassword] = useState("123");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  const [registerName, setRegisterName] = useState("");
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [registerRole, setRegisterRole] = useState("Technician");
  const [partnerName, setPartnerName] = useState("");
  const [language, setLanguage] = useState("FR");
  const [languageOpen, setLanguageOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerError, setScannerError] = useState("");
  const [scannerScanned, setScannerScanned] = useState(false);
  const [scannerRequestIndex, setScannerRequestIndex] = useState(null);
  const [laborCost, setLaborCost] = useState("150");
  const [forceOutOfWarranty, setForceOutOfWarranty] = useState(false);
  const [toast, setToast] = useState("");
  const [importModal, setImportModal] = useState(false);
  const [importReport, setImportReport] = useState(null);
  const [documentRepair, setDocumentRepair] = useState(null);
  const [reqSerialFocused, setReqSerialFocused] = useState(null);
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const t = (key) => TRANSLATIONS[language][key] || key;
  const formatText = (key, values = {}) => Object.entries(values).reduce(
    (text, [name, value]) => text.replace(new RegExp(`\\{${name}\\}`, "g"), String(value)),
    t(key)
  );
  const repeatCountText = (count) => {
    if (Number(count) === 1) return t("repeatCountOne");
    if (Number(count) === 2) return t("repeatCountTwo");
    return formatText("repeatCount", { count });
  };
  const languageName = { EN: "English", FR: "Français", AR: "العربية" };
  const statusText = (status) => STATUS_TRANSLATIONS[language][status] || t("unknownStatus");
  const roleText = (role) => String(role || "").split(" / ").map(item =>
    ROLE_TRANSLATION_KEYS[item] ? t(ROLE_TRANSLATION_KEYS[item]) : item
  ).join(" / ");
  const actorText = (actor) => String(actor || "").replace(
    /\b(Partner|Reception|Technician|Manager)\b/g,
    role => roleText(role)
  );
  const catalogText = (item, kind) => CATALOG_TRANSLATIONS[language][kind][item.id] ||
    (kind === "parts" ? item.name : item.label);
  const localizedPartName = (name) => {
    const part = metadata.parts.find(entry => entry.name === name);
    return part ? catalogText(part, "parts") : name;
  };
  const quoteStatusText = (status) => {
    const normalized = String(status || "").toLowerCase();
    if (normalized.includes("approv")) return t("quoteApproved");
    if (normalized.includes("reject") || normalized.includes("refus")) return t("quoteRejected");
    return t("quotePending");
  };
  const formatDate = (value, includeTime = false) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";
    const locales = { FR: "fr-FR", EN: "en-GB", AR: "ar-MA" };
    return date.toLocaleString(locales[language], {
      year: "numeric",
      month: "short",
      day: "numeric",
      ...(includeTime ? { hour: "2-digit", minute: "2-digit" } : {})
    });
  };
  const localizeApiError = (error, fallbackKey = "serverError") => {
    const message = String(error || "").toLowerCase();
    if (!message) return t(fallbackKey);
    if (message.includes("email") && (message.includes("incorrect") || message.includes("mot de passe"))) return t("invalidCredentials");
    if (message.includes("existe déjà") || message.includes("already in use")) return t("duplicateEmail");
    if (message.includes("tous les champs") || message.includes("required fields")) return t("requiredFields");
    if (message.includes("rôle valide") || message.includes("invalid role")) return t("invalidRole");
    if (message.includes("nom du partenaire") || message.includes("partner name")) return t("partnerNameRequired");
    if (message.includes("authentification requise") || message.includes("authentication is required")) return t("authenticationRequired");
    if (message.includes("session invalide") || message.includes("session is no longer")) return t("invalidSession");
    if (message.includes("notifications non autorisées")) return t("notificationUnauthorized");
    if (message.includes("aucun partenaire associé")) return t("partnerAccountMissing");
    if (message.includes("notification introuvable")) return t("notificationNotFound");
    if (message.includes("terminal") && (message.includes("introuvable") || message.includes("not found"))) return t("terminalNotFound");
    if (message.includes("repair introuvable") || message === "not found") return t("repairNotFound");
    if (message.includes("partenaire propriétaire")) return t("quoteOwnerOnly");
    if (message.includes("seul un partenaire")) return t("partnerOnly");
    if (message.includes("ajoutez au moins")) return t("requestNeedsTerminal");
    if (message.includes("appartient à un autre partenaire")) return t("terminalOwnedElsewhere");
    if (message.includes("modèle et la date d’achat")) return t("newTerminalRequiredError");
    if (message.includes("transition") && message.includes("interdite")) return t("transitionRejected");
    if (message.includes("action réservée au technicien")) return t("technicianOnly");
    if (message.includes("ne peut pas être modifié à cette étape")) return t("repairWrongStep");
    if (message.includes("saisissez le diagnostic")) return t("diagnosisRequired");
    if (message.includes("pièces sélectionnées")) return t("invalidParts");
    if (message.includes("forçage hors garantie")) return t("forceWarrantyTechnicianOnly");
    if (message.includes("devis approuvé")) return t("warrantyQuoteApprovalRequired");
    if (message.includes("ne nécessite pas de devis")) return t("quoteNotRequiredUnderWarranty");
    if (message.includes("main-d’œuvre")) return t("positiveLaborRequired");
    if (message.includes("réception finale")) return t("finalReceiptNotAllowed");
    if (message.includes("déjà confirmée")) return t("receiptAlreadyConfirmed");
    if (message.includes("statistiques réservées")) return t("managerStatsOnly");
    if (message.includes("import réservé")) return t("importRoleOnly");
    if (message.includes("aucun fichier")) return t("noFileUploaded");
    if (message.includes("aucune feuille")) return t("noWorksheet");
    return t(fallbackKey);
  };
  const notificationCopy = (notification) => {
    const rawTitle = String(notification.title || "").toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const rawMessage = String(notification.message || "");
    const normalized = `${rawTitle} ${rawMessage.toLowerCase()}`
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const containsAny = (...terms) => terms.some(term => normalized.includes(term));
    const serial = notification.serial_number ||
      (rawMessage.match(/\b(?:POS|SN|FT)[-A-Z0-9]{3,}\b/i) || [])[0] || t("terminalSingular");
    const partnerMatch = rawMessage.match(/demande de\s+([^:,.]+?)\s*:\s*(?:tpe|terminal)\b/i) ||
      rawMessage.match(/request from\s+(.+?)\s+for\s+(?:the\s+)?terminal\b/i) ||
      rawMessage.match(/(?:closed by|clôturé par|cloture par)\s+([^:,.]+)/i);
    const partner = notification.target_partner_name || notification.partner_name ||
      (partnerMatch && partnerMatch[1].trim()) || t("partnerLabel");
    const total = (rawMessage.match(/total\s*:\s*([\d.,]+)\s*DH/i) || [])[1] || "0";
    let titleKey = "notificationGeneric";
    let messageKey = "notificationGenericMessage";
    if (containsAny("demande", "request", "طلب جديد", "طلب من الشريك")) {
      titleKey = "notificationNewRequest";
      messageKey = "notificationNewRequestMessage";
    } else if (containsAny("devis", "quote", "عرض السعر")) {
      const approved = containsAny("approv", "approved", "موافقة");
      titleKey = approved ? "notificationQuoteApproved" : "notificationQuotePending";
      const isManager = String(notification.target_role || notification.role || "").toLowerCase() === "manager";
      messageKey = approved
        ? "notificationQuoteApprovedMessage"
        : isManager ? "notificationQuotePendingManagerMessage" : "notificationQuotePendingPartnerMessage";
    } else if (containsAny("atelier", "workshop", "received", "وصل الجهاز", "استلام الجهاز")) {
      titleKey = "notificationReceived";
      messageKey = "notificationReceivedMessage";
    } else if (containsAny("clotur", "closed", "أغلق", "إغلاق التذكرة")) {
      titleKey = "notificationClosed";
      messageKey = "notificationClosedMessage";
    } else if (containsAny("ready to ship", "pret a expedier", "جاهز للشحن")) {
      titleKey = "notificationReadyToShip";
      messageKey = "notificationReadyToShipMessage";
    } else if (containsAny("expedie", "shipped", "تم الشحن")) {
      titleKey = "notificationShipped";
      messageKey = "notificationShippedMessage";
    }
    return {
      title: t(titleKey),
      message: formatText(messageKey, { serial, partner, total })
    };
  };
  const warrantyText = (terminal) => {
    if (terminal.force_out_of_warranty) return `${t("outWarranty")} • ${t("quoteRequired")}`;
    const days = terminal.warranty_days_remaining;
    if (typeof days !== "number") return terminal.is_under_warranty ? t("warranty") : t("outWarranty");
    return days >= 0
      ? `${t("warranty")} • ${days} ${t("daysRemaining")}`
      : `${t("outWarranty")} • ${Math.abs(days)} ${t("daysExpired")}`;
  };
  const getRequestTerminal = (item) => allTerminals.find(terminal =>
    terminal.serial_number.toLowerCase() === item.serial_number.trim().toLowerCase()
  );
  const getRequestWarranty = (item) => {
    const terminal = getRequestTerminal(item);
    const endDate = terminal ? terminal.warranty_end_date : (() => {
      if (!item.purchase_date || Number.isNaN(Date.parse(item.purchase_date))) return null;
      const end = new Date(`${item.purchase_date}T00:00:00Z`);
      end.setUTCFullYear(end.getUTCFullYear() + 1);
      return end.toISOString().slice(0, 10);
    })();
    if (!endDate) return null;
    const days = terminal && typeof terminal.warranty_days_remaining === "number"
      ? terminal.warranty_days_remaining
      : Math.ceil((new Date(`${endDate}T00:00:00Z`) - new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00Z`)) / 86400000);
    return { endDate, days, isUnderWarranty: days >= 0 };
  };
  const updateReqItem = (index, changes) => setReqItems(current =>
    current.map((item, itemIndex) => itemIndex === index ? { ...item, ...changes } : item)
  );
  const apiFetch = (url, options = {}) => fetch(url, {
    ...options,
    headers: {
      ...(options.headers || {}),
      ...(user && user.access_token ? { Authorization: `Bearer ${user.access_token}` } : {})
    }
  });
  const showToast = (message) => setToast(message);

  const [activeTab, setActiveTab] = useState("Home");
  const [repairs, setRepairs] = useState([]);
  const [allTerminals, setAllTerminals] = useState([]);
  const [notificationsList, setNotificationsList] = useState([]);
  const [metadata, setMetadata] = useState({ problems: [], parts: [] });
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [expandedRepairId, setExpandedRepairId] = useState(null);
  const [excelFormat, setExcelFormat] = useState("defective");

  const [selectedRepair, setSelectedRepair] = useState(null);
  const [diagText, setDiagText] = useState("");
  const [selectedParts, setSelectedParts] = useState([]);

  const [termSerialQuery, setTermSerialQuery] = useState("");
  const [terminalInfo, setTerminalInfo] = useState(null);
  const [termLoading, setTermLoading] = useState(false);

  const [reqModal, setReqModal] = useState(false);
  const [notifModal, setNotifModal] = useState(false);
  const [reqItems, setReqItems] = useState([
    { serial_number: "", model: "", batch_number: "BATCH-2026-A", purchase_date: new Date().toISOString().slice(0, 10), problem_id: 1, photo_url: "" }
  ]);

  const handleLogin = async (overrideEmail) => {
    const loginEmail = (overrideEmail || email).trim();
    setAuthLoading(true);
    setAuthError("");
    try {
      const res = await fetch(`${API_BASE}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password })
      });
      const data = await res.json();
      if (res.ok) {
        setUser(data);
        setActiveTab("Home");
      } else {
        setAuthError(localizeApiError(data.error, "invalidCredentials"));
      }
    } catch (e) {
      setAuthError(t("serverConnectionError"));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegister = async () => {
    setAuthLoading(true);
    setAuthError("");
    try {
      const res = await fetch(`${API_BASE}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: registerName.trim(),
          email: registerEmail.trim(),
          password: registerPassword,
          role: registerRole,
          partner_name: registerRole === "Partner" ? partnerName.trim() : undefined
        })
      });
      const data = await res.json();
      if (res.ok) {
        setUser(data);
        setActiveTab("Home");
      } else {
        setAuthError(localizeApiError(data.error, "accountCreateError"));
      }
    } catch (e) {
      setAuthError(t("serverConnectionError"));
    } finally {
      setAuthLoading(false);
    }
  };

  const loadData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const metaRes = await apiFetch(`${API_BASE}/metadata`);
      const metaData = await metaRes.json();
      setMetadata(metaData);

      const query = user.role === "Partner" ? `?role=Partner&partner_id=${user.partner_id}` : "";
      const repRes = await apiFetch(`${API_BASE}/repairs${query}`);
      const repData = await repRes.json();
      if (Array.isArray(repData)) setRepairs(repData);

      const termListRes = await apiFetch(`${API_BASE}/terminals${query}`);
      const termListData = await termListRes.json();
      if (Array.isArray(termListData)) setAllTerminals(termListData);

      if (user.role === "Manager") {
        const stRes = await apiFetch(`${API_BASE}/stats`);
        const stData = await stRes.json();
        setStats(stData);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) loadData();
  }, [user]);

  const fetchNotifications = async () => {
    if (!user) return;
    try {
      const role = String(user.role || "").trim();
      const params = new URLSearchParams({ role });
      if (role.toLowerCase() === "partner") params.set("partner_id", String(user.partner_id));
      const response = await apiFetch(`${API_BASE}/notifications?${params.toString()}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || t("detailsLoadError"));
      const list = Array.isArray(data) ? data : (Array.isArray(data.notifications) ? data.notifications : []);
      setNotificationsList(list.map(notification => ({
        ...notification,
        is_read: notification.is_read ?? notification.read ?? false
      })));
    } catch (error) {
      console.error("Unable to load notifications:", error);
    }
  };

  useEffect(() => {
    if (!user) {
      setNotificationsList([]);
      return undefined;
    }
    fetchNotifications();
    const intervalId = setInterval(fetchNotifications, 5000);
    return () => clearInterval(intervalId);
  }, [user]);

  const unreadNotificationCount = notificationsList.filter(notification => !notification.is_read).length;

  const openRepairDetails = async (repairId) => {
    try {
      const res = await apiFetch(`${API_BASE}/repairs/${repairId}`);
      const data = await res.json();
      if (res.ok) {
        setSelectedRepair(data);
        setDiagText(data.technician_diagnosis || "");
        setSelectedParts(data.diagnosis_part_ids || []);
        setLaborCost(String(data.quote ? data.quote.labor_cost : 150));
        setForceOutOfWarranty(Boolean(data.force_out_of_warranty));
      } else showToast(localizeApiError(data.error, "detailsLoadError"));
    } catch (e) {
      showToast(t("detailsLoadError"));
    }
  };

  const markAllNotificationsRead = async () => {
    try {
      const response = await apiFetch(`${API_BASE}/notifications/read-all`, { method: "PUT" });
      const data = await response.json();
      if (!response.ok) throw new Error(localizeApiError(data.error, "updateFailed"));
      await fetchNotifications();
    } catch (error) {
      showToast(error.message || t("updateFailed"));
    }
  };

  const openNotification = async (notification) => {
    try {
      const response = await apiFetch(`${API_BASE}/notifications/${notification.id}/read`, { method: "PUT" });
      const data = await response.json();
      if (!response.ok) throw new Error(localizeApiError(data.error, "updateFailed"));
      await fetchNotifications();
      setNotifModal(false);
      if (notification.repair_id) {
        setActiveTab("Repairs");
        await openRepairDetails(notification.repair_id);
      }
    } catch (error) {
      showToast(error.message || t("updateFailed"));
    }
  };

  const performTransition = async (repairId, newStatus, transitionData = {}, successToastKey) => {
    try {
      const body = {
        new_status: newStatus,
        status: newStatus,
        user_name: `${user.name} (${user.role})`,
        ...transitionData
      };

      let res = await apiFetch(`${API_BASE}/repairs/${repairId}/transition`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      if (res.status === 404 || res.status === 405) {
        res = await apiFetch(`${API_BASE}/repairs/${repairId}/status`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body)
        });
      }
      if (res.ok) {
        await loadData();
        await fetchNotifications();
        if (selectedRepair && String(selectedRepair.id) === String(repairId)) await openRepairDetails(repairId);
        const toastByStatus = {
          Received: "receiptConfirmed",
          Diagnosing: "diagnosisStarted",
          Repairing: "repairStarted",
          "Awaiting approval": "quoteSubmittedToast",
          "QC check": "qcSentToast",
          "Ready to ship": "qcPassedToast",
          Shipped: "terminalShippedToast",
          Closed: "deliveryConfirmedToast",
          "No fault / scrap": "noFaultToast"
        };
        showToast(t(successToastKey || toastByStatus[newStatus] || "requestUpdateSuccess"));
      } else {
        const error = await res.json();
        showToast(localizeApiError(error.error, "transitionRejected"));
      }
    } catch (e) {
      showToast(t("updateFailed"));
    }
  };

  const performQuoteDecision = async (repairId, decision) => {
    const repair = (selectedRepair && String(selectedRepair.id) === String(repairId) ? selectedRepair : null) ||
      repairs.find(entry => String(entry.id) === String(repairId));
    if (!canActForRole(user.role, "Awaiting approval", repair, user.partner_id)) {
      showToast(t("quoteOwnerOnly"));
      return;
    }

    try {
      const response = await apiFetch(`${API_BASE}/repairs/${repairId}/quote-decision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision })
      });
      const data = await response.json();
      if (!response.ok) {
        showToast(localizeApiError(data.error, "transitionRejected"));
        return;
      }
      await loadData();
      await fetchNotifications();
      if (selectedRepair && String(selectedRepair.id) === String(repairId)) await openRepairDetails(repairId);
      showToast(t(decision === "approved" ? "quoteApprovedToast" : "quoteRejectedToast"));
    } catch (error) {
      showToast(t("updateFailed"));
    }
  };

  const handleTransition = async (newStatus, includeTechData = false, successToastKey) => {
    if (!selectedRepair) return;
    const body = {};
    if (includeTechData || newStatus === "Awaiting approval") {
      body.diagnosis = diagText;
      body.part_ids = selectedParts;
      body.labor_cost = Number(laborCost);
      body.force_out_of_warranty = forceOutOfWarranty;
    }
    return performTransition(selectedRepair.id, newStatus, body, successToastKey);
  };

  const handleSaveDiagnosis = async () => {
    if (!selectedRepair) return;
    try {
      const res = await apiFetch(`${API_BASE}/repairs/${selectedRepair.id}/diagnosis`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ diagnosis: diagText, part_ids: selectedParts })
      });
      const data = await res.json();
      if (!res.ok) return showToast(localizeApiError(data.error, "diagnosisSaveError"));
      await loadData();
      await openRepairDetails(selectedRepair.id);
      showToast(t("diagnosisSavedToast"));
    } catch (error) {
      showToast(t("diagnosisSaveError"));
    }
  };

  const handleCreateRequest = async () => {
    const validItems = reqItems.filter(it => it.serial_number.trim() !== "");
    if (validItems.length === 0) {
      return showToast(t("missingSerialError"));
    }
    if (validItems.some(item => !getRequestTerminal(item) && (!item.model.trim() || !item.purchase_date))) {
      return showToast(t("newTerminalRequiredError"));
    }
    try {
      const res = await apiFetch(`${API_BASE}/requests`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          partner_id: user.partner_id,
          role: user.role,
          user_name: user.name,
          items: validItems
        })
      });
      const data = await res.json();
      if (res.ok) {
        const repeatCount = data.repairs.filter(r => r.is_repeat_repair).length;
        setReqModal(false);
        setReqItems([{ serial_number: "", model: "", batch_number: "BATCH-2026-A", purchase_date: new Date().toISOString().slice(0, 10), problem_id: 1, photo_url: "" }]);
        await loadData();
        await fetchNotifications();
        if (repeatCount > 0) {
          showToast(formatText("repeatRequestToast", {
            requestId: data.requestId, count: repeatCount
          }));
        } else {
          showToast(formatText("requestCreatedToast", {
            requestId: data.requestId,
            count: validItems.length,
            unit: validItems.length === 1 ? t("terminalSingular") : t("terminalPlural")
          }));
        }
      } else {
        showToast(localizeApiError(data.error, "requestSubmitError"));
      }
    } catch (e) {
      showToast(t("requestSubmitError"));
    }
  };

  const handleSearchTerminal = async (customSerial) => {
    const sn = (customSerial || termSerialQuery).trim();
    if (!sn) {
      setTerminalInfo(null);
      return;
    }
    setTermLoading(true);
    setTerminalInfo(null);
    try {
      const res = await apiFetch(`${API_BASE}/terminals/${encodeURIComponent(sn)}`);
      const data = await res.json();
      if (res.ok) {
        setTerminalInfo(data);
      } else {
        showToast(localizeApiError(data.error, "terminalNotFound"));
      }
    } catch (e) {
      showToast(t("serverError"));
    } finally {
      setTermLoading(false);
    }
  };

  const handleOpenScanner = async (requestIndex = null) => {
    setScannerError("");
    setScannerScanned(false);
    setScannerRequestIndex(requestIndex);
    if (requestIndex !== null) setTermSerialQuery("");
    setScannerOpen(true);
    if (!cameraPermission || !cameraPermission.granted) {
      try {
        const permission = await requestCameraPermission();
        if (!permission.granted) setScannerError(t("cameraPermissionDenied"));
      } catch (error) {
        setScannerError(t("cameraUnavailable"));
      }
    }
  };

  const handleBarcodeScanned = ({ data }) => {
    if (!data || scannerScanned) return;
    setScannerScanned(true);
    setScannerOpen(false);
    if (scannerRequestIndex !== null) {
      setReqItems(current => current.map((item, index) =>
        index === scannerRequestIndex ? { ...item, serial_number: data.trim() } : item
      ));
      return;
    }
    setTermSerialQuery(data);
    setActiveTab("Terminals");
    handleSearchTerminal(data);
  };

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(""), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const handlePickPhoto = async (itemIndex) => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.65,
        base64: true
      });
      if (result.canceled || !result.assets || !result.assets[0]) return;
      const asset = result.assets[0];
      const mimeType = asset.mimeType || "image/jpeg";
      const photo = asset.base64 ? `data:${mimeType};base64,${asset.base64}` : asset.uri;
      setReqItems(current => current.map((item, index) =>
        index === itemIndex ? { ...item, photo_url: photo } : item
      ));
    } catch (error) {
      showToast(t("photoSelectError"));
    }
  };

  const handleLogout = async () => {
    try {
      await apiFetch(`${API_BASE}/logout`, { method: "POST" });
    } catch (error) {
      console.error("Logout request failed", error);
    } finally {
      setUser(null);
      setSelectedRepair(null);
      setExpandedRepairId(null);
    }
  };

  const handleExcelUpload = async (format = excelFormat) => {
    try {
      const selection = await DocumentPicker.getDocumentAsync({
        type: [
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "application/vnd.ms-excel",
          "text/csv"
        ],
        copyToCacheDirectory: true,
        multiple: false
      });
      if (selection.canceled || !selection.assets || !selection.assets[0]) return;
      const file = selection.assets[0];
      const formData = new FormData();
      if (file.file) formData.append("file", file.file, file.name);
      else formData.append("file", { uri: file.uri, name: file.name, type: file.mimeType || "application/octet-stream" });
      formData.append("format", format);
      const res = await apiFetch(`${API_BASE}/import-excel`, { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) return showToast(localizeApiError(data.error, "excelImportError"));
      await loadData();
      setImportReport(data);
      setImportModal(true);
      showToast(formatText("excelImportSuccess", { imported: data.imported, repeats: data.repeats }));
    } catch (error) {
      showToast(t("excelImportError"));
    }
  };

  const getStatusBadge = (status) => {
    if (status === "Submitted") return { bg: COLORS.orangeSoft, color: COLORS.orange };
    if (status === "Diagnosing" || status === "QC check") return { bg: COLORS.purpleSoft, color: COLORS.purple };
    if (status === "Repairing") return { bg: COLORS.orangeSoft, color: COLORS.orange };
    if (status === "Ready to ship" || status === "Closed") return { bg: COLORS.greenSoft, color: COLORS.green };
    if (status === "Shipped") return { bg: COLORS.blueSoft, color: COLORS.blue };
    if (status === "Awaiting approval") return { bg: COLORS.orangeSoft, color: COLORS.orange };
    if (status === "No fault / scrap") return { bg: COLORS.redSoft, color: COLORS.red };
    if (status === "Received") return { bg: COLORS.blueSoft, color: COLORS.blue };
    return { bg: COLORS.line, color: COLORS.muted };
  };

  const filteredRepairs = useMemo(() => {
    return repairs.filter(r => {
      const q = search.toLowerCase();
      const matchSearch = [r.id, r.serial_number, r.model, r.partner_name]
        .some(value => String(value || "").toLowerCase().includes(q));
      const matchStatus = statusFilter === "All" || r.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [repairs, search, statusFilter]);
  const partnerRequests = useMemo(() => {
    const requestMap = new Map();
    repairs.forEach(repair => {
      const requestId = repair.request_id || repair.id;
      const request = requestMap.get(requestId) || { id: requestId, repairs: [] };
      request.repairs.push(repair);
      requestMap.set(requestId, request);
    });
    return Array.from(requestMap.values());
  }, [repairs]);
  const activeRepairCount = repairs.filter(repair => !["Closed", "Shipped"].includes(repair.status)).length;
  const inRepairCount = repairs.filter(repair => ["Repairing", "QC check"].includes(repair.status)).length;
  const toShipCount = repairs.filter(repair => ["Ready to ship", "No fault / scrap"].includes(repair.status)).length;
  const selectedRepairUnderWarranty = Boolean(selectedRepair && selectedRepair.is_under_warranty && !forceOutOfWarranty);
  const canActOnSelectedRepair = selectedRepair && canActForRole(user.role, selectedRepair.status, selectedRepair, user.partner_id);
  const waitingRole = selectedRepair && WORKFLOW_WAITING_ON[selectedRepair.status];
  const getTimelineStatuses = (repair) => {
    const history = repair.status_history || [];
    const exceptionalStatuses = ["Awaiting approval", "No fault / scrap"];
    const statuses = [...PRIMARY_WORKFLOW_STATUSES];
    history.forEach((event, eventIndex) => {
      if (!exceptionalStatuses.includes(event.new_status) || statuses.includes(event.new_status)) return;
      const previousPrimary = history.slice(0, eventIndex).reverse()
        .find(entry => PRIMARY_WORKFLOW_STATUSES.includes(entry.new_status));
      const insertAt = previousPrimary ? statuses.indexOf(previousPrimary.new_status) + 1 : 0;
      statuses.splice(insertAt, 0, event.new_status);
    });
    return statuses.filter(status =>
      !exceptionalStatuses.includes(status) ||
      status === repair.status ||
      history.some(event => event.new_status === status)
    );
  };

  if (!user) {
    return (
      <LanguageContext.Provider value={language}>
      <View style={styles.phoneWrapper}>
        <ScrollView
          style={styles.loginScroll}
          contentContainerStyle={styles.loginContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.languageDropdownAnchor}>
            <TouchableOpacity
              style={styles.languageDropdownButton}
              onPress={() => setLanguageOpen(open => !open)}
              accessibilityRole="button"
              accessibilityLabel={languageName[language]}
            >
              <Ionicons name="globe-outline" size={15} color={COLORS.ink} />
              <Text style={styles.languageDropdownButtonText}>{language}</Text>
              <Ionicons name={languageOpen ? "chevron-up" : "chevron-down"} size={13} color={COLORS.muted} />
            </TouchableOpacity>
            {languageOpen ? (
              <View style={styles.languageDropdownMenu}>
                {["EN", "FR", "AR"].map(code => (
                  <TouchableOpacity
                    key={code}
                    onPress={() => { setLanguage(code); setLanguageOpen(false); }}
                    style={[styles.languageDropdownOption, language === code && styles.languageDropdownOptionActive]}
                  >
                    <Text style={[styles.languageDropdownOptionText, language === code && styles.languageDropdownOptionTextActive]}>
                      {languageName[code]} ({code})
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            ) : null}
          </View>
          <View style={{ alignItems: "center", marginBottom: 32 }}>
            <View style={[styles.logoBox, { width: 56, height: 56, borderRadius: 18, marginBottom: 12 }]}>
              <Ionicons name="flash" size={28} color={COLORS.white} />
            </View>
            <Text style={styles.appTitle}>POS Care</Text>
            <Text style={styles.loginBrandSubtitle}>{t("appBrandSubtitle")}</Text>
          </View>

          <View style={styles.card}>
            {isRegistering ? (
              <>
                <Text style={styles.label}>{t("fullName")}</Text>
                <LocalizedTextInput value={registerName} onChangeText={setRegisterName} style={styles.input} autoCapitalize="words" />

                <Text style={styles.label}>{t("email")}</Text>
                <LocalizedTextInput value={registerEmail} onChangeText={setRegisterEmail} style={styles.input} autoCapitalize="none" keyboardType="email-address" />

                <Text style={styles.label}>{t("password")}</Text>
                <LocalizedTextInput value={registerPassword} onChangeText={setRegisterPassword} style={styles.input} secureTextEntry />

                <Text style={styles.label}>{t("chooseRole")}</Text>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
                  {["Partner", "Reception", "Technician", "Manager"].map((role) => (
                    <TouchableOpacity
                      key={role}
                      style={[styles.quickRoleBtn, registerRole === role && { backgroundColor: COLORS.blue }]}
                      onPress={() => setRegisterRole(role)}
                    >
                      <Text style={[styles.quickRoleText, { color: registerRole === role ? COLORS.white : COLORS.blue }]}>
                        {roleText(role)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {registerRole === "Partner" ? (
                  <>
                    <Text style={styles.label}>{t("partnerName")}</Text>
                    <LocalizedTextInput value={partnerName} onChangeText={setPartnerName} style={styles.input} />
                  </>
                ) : null}
              </>
            ) : (
              <>
                <Text style={styles.label}>{t("email")}</Text>
                <LocalizedTextInput value={email} onChangeText={setEmail} style={styles.input} autoCapitalize="none" />

                <Text style={styles.label}>{t("password")}</Text>
                <LocalizedTextInput value={password} onChangeText={setPassword} style={styles.input} secureTextEntry />
              </>
            )}

            {authError ? (
              <Text style={[styles.smallLabel, { color: COLORS.red, marginBottom: 10, textAlign: "center" }]}>
                {authError}
              </Text>
            ) : null}

            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={isRegistering ? handleRegister : () => handleLogin()}
              disabled={authLoading}
            >
              <Text style={styles.primaryBtnText}>
                {authLoading ? (isRegistering ? t("register") : t("login")) : (isRegistering ? t("register") : t("login"))}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.quickRoleBtn, { alignSelf: "center", marginTop: 10 }]}
              onPress={() => { setIsRegistering(!isRegistering); setAuthError(""); }}
            >
              <Text style={styles.quickRoleText}>
                {isRegistering ? t("switchToLogin") : t("switchToRegister")}
              </Text>
            </TouchableOpacity>
          </View>

          {!isRegistering ? (
            <>
              <Text style={[styles.smallLabel, { textAlign: "center", marginVertical: 14 }]}>
                {t("quickLogin")}:
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "center" }}>
                {[
                  { label: "Partner", mail: "partner@poscare.ma" },
                  { label: "Reception", mail: "reception@poscare.ma" },
                  { label: "Technician", mail: "tech@poscare.ma" },
                  { label: "Manager", mail: "admin@poscare.ma" },
                ].map((acc) => (
                  <TouchableOpacity
                    key={acc.label}
                    style={styles.quickRoleBtn}
                    onPress={() => { setEmail(acc.mail); handleLogin(acc.mail); }}
                  >
                    <Text style={styles.quickRoleText}>{roleText(acc.label)}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          ) : null}
        </ScrollView>
      </View>
      </LanguageContext.Provider>
    );
  }

  return (
    <LanguageContext.Provider value={language}>
    <View style={styles.phoneWrapper}>
      <View style={[styles.container, language === "AR" && { direction: "rtl" }]}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.bg} />

        <View style={styles.header}>
          <View>
            <Text style={styles.appSubtitle}>{t("greeting")}, {user.name}</Text>
            <Text style={styles.appTitle}>POS Care</Text>
          </View>
          <View style={styles.headerActions}>
            {activeTab === "Home" ? (
              <TouchableOpacity
                onPress={async () => {
                  await fetchNotifications();
                  setNotifModal(true);
                }}
                style={styles.notificationButton}
                accessibilityLabel={t("notifications")}
              >
                <Ionicons name="notifications-outline" size={20} color={COLORS.ink} />
                {unreadNotificationCount > 0 ? (
                  <View style={styles.notificationBadge}>
                    <Text style={styles.notificationBadgeText}>
                      {unreadNotificationCount > 99 ? "99+" : unreadNotificationCount}
                    </Text>
                  </View>
                ) : null}
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity onPress={handleLogout} style={styles.logoutIconBtn} accessibilityLabel={t("logOut")}>
              <Ionicons name="log-out-outline" size={20} color={COLORS.muted} />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
          {loading ? (
            <ActivityIndicator size="large" color={COLORS.blue} style={{ marginTop: 40 }} />
          ) : activeTab === "Terminals" ? (
            /* ONGLET TERMINALS : RECHERCHE + LISTE COMPLÈTE */
            <View>
              <Text style={styles.pageTitle}>{t("terminalsWarrantyTitle")}</Text>
              <View style={styles.searchRow}>
                <LocalizedTextInput
                  value={termSerialQuery}
                  onChangeText={(txt) => {
                    setTermSerialQuery(txt);
                    if (txt.trim() === "") setTerminalInfo(null);
                  }}
                  onSubmitEditing={() => handleSearchTerminal()}
                  placeholder={t("searchSerialPlaceholder")}
                  style={[styles.input, { flex: 1, marginBottom: 0 }]}
                />
                <TouchableOpacity style={styles.scanBtn} accessibilityLabel={t("scan")} onPress={handleOpenScanner}>
                  <Ionicons name="barcode-outline" size={22} color={COLORS.white} />
                </TouchableOpacity>
              </View>

              {termLoading && <ActivityIndicator color={COLORS.blue} />}

              {terminalInfo ? (
                <View>
                  <TouchableOpacity
                    onPress={() => { setTerminalInfo(null); setTermSerialQuery(""); }}
                    style={{ flexDirection: "row", alignItems: "center", marginBottom: 12 }}
                  >
                    <Ionicons name="arrow-back" size={16} color={COLORS.blue} />
                    <Text style={[styles.linkButtonText, { marginStart: 6 }]}>
                      {t("backToTerminals")}
                    </Text>
                  </TouchableOpacity>

                  <View style={styles.card}>
                    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                      <Text style={styles.cardTitle}>{terminalInfo.model}</Text>
                      <View style={[styles.badge, { backgroundColor: terminalInfo.is_under_warranty ? COLORS.greenSoft : COLORS.redSoft }]}>
                        <Text style={[styles.badgeText, { color: terminalInfo.is_under_warranty ? COLORS.green : COLORS.red }]}>
                          {warrantyText(terminalInfo)}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.metaText}>{t("serialLabel")}: {terminalInfo.serial_number}</Text>
                    <Text style={styles.metaText}>{t("batchLabel")}: {terminalInfo.batch_number || t("notAvailable")}</Text>
                    <Text style={styles.metaText}>{t("partnerLabel")}: {terminalInfo.partner_name}</Text>
                    <Text style={styles.metaText}>{t("purchaseDateLabel")}: {terminalInfo.purchase_date ? formatDate(terminalInfo.purchase_date) : t("notAvailable")}</Text>
                    <Text style={styles.metaText}>{t("warrantyEndLabel")}: {formatDate(terminalInfo.warranty_end_date)}</Text>
                  </View>
                  {terminalInfo.repair_count > 1 ? (
                    <View style={styles.repeatPill}>
                      <Ionicons name="warning" size={14} color={COLORS.red} />
                      <Text style={styles.repeatPillText}>{repeatCountText(terminalInfo.repair_count - 1)}</Text>
                    </View>
                  ) : null}

                  <Text style={[styles.sectionTitle, { marginTop: 10 }]}>
                    {t("visitHistory")} ({terminalInfo.repair_history.length})
                  </Text>
                  {terminalInfo.repair_history.length === 0 ? (
                    <Text style={styles.emptyText}>{t("noTerminalRepairs")}</Text>
                  ) : (
                    terminalInfo.repair_history.map((h) => (
                      <View key={h.id} style={styles.card}>
                        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                          <Text style={styles.cardTitle}>{h.id}</Text>
                          <Text style={[styles.smallLabel, { color: COLORS.blue }]}>{statusText(h.status)}</Text>
                        </View>
                        <Text style={styles.metaText}>{t("problem")}: {catalogText({ id: h.reported_problem_id, label: h.problem_label }, "problems")}</Text>
                        <Text style={styles.smallLabel}>{formatDate(h.created_at)}</Text>
                      </View>
                    ))
                  )}
                </View>
              ) : (
                <View>
                  <Text style={[styles.sectionTitle, { marginTop: 6 }]}>
                    {t("allTerminals")} ({allTerminals.length})
                  </Text>
                  {allTerminals.length === 0 ? (
                    <Text style={styles.emptyText}>{t("noTerminals")}</Text>
                  ) : (
                    allTerminals.map((terminal) => (
                      <TouchableOpacity
                        key={terminal.serial_number}
                        style={styles.card}
                        onPress={() => {
                          setTermSerialQuery(terminal.serial_number);
                          handleSearchTerminal(terminal.serial_number);
                        }}
                      >
                        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                          <Text style={styles.cardTitle}>{terminal.serial_number}</Text>
                          <View style={[styles.badge, { backgroundColor: terminal.is_under_warranty ? COLORS.greenSoft : COLORS.redSoft }]}>
                            <Text style={[styles.badgeText, { color: terminal.is_under_warranty ? COLORS.green : COLORS.red }]}>
                              {warrantyText(terminal)}
                            </Text>
                          </View>
                        </View>
                        <Text style={styles.metaText}>{terminal.model} • {t("batchLabel")} : {terminal.batch_number || t("notAvailable")}</Text>
                        <Text style={styles.metaText}>{t("partnerLabel")} : {terminal.partner_name} • {t("visitHistory")} : {terminal.repair_count}</Text>
                      </TouchableOpacity>
                    ))
                  )}
                </View>
              )}
            </View>
          ) : activeTab === "Stats" && user.role === "Manager" ? (
            <View>
              <Text style={styles.pageTitle}>{t("statsImport")}</Text>
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>{t("managerImport")}</Text>
                {[
                  ["defective", t("importDefective")],
                  ["total-faulty", t("importFaultyTotal")],
                  ["repaired", t("importRepaired")]
                ].map(([format, label]) => (
                  <TouchableOpacity key={format} style={[styles.importButton, { marginTop: 6 }]} onPress={() => { setExcelFormat(format); setImportModal(true); }}>
                    <Ionicons name="cloud-upload-outline" size={16} color={COLORS.blue} />
                    <Text style={styles.importButtonText}>{label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {stats && (
                <View>
                  <View style={styles.kpiRow}>
                    <View style={[styles.kpiCard, { flex: 1 }]}>
                      <Text style={styles.kpiValue}>{stats.total_repairs}</Text>
                      <Text style={styles.kpiLabel}>{t("totalRepairs")}</Text>
                    </View>
                    <View style={[styles.kpiCard, { flex: 1 }]}>
                      <Text style={styles.kpiValue}>{stats.repeat_repairs}</Text>
                      <Text style={styles.kpiLabel}>{t("repeat")}</Text>
                    </View>
                    <View style={[styles.kpiCard, { flex: 1 }]}>
                      <Text style={styles.kpiValue}>
                        {stats.mttr ? stats.mttr.hours : 0} {t("hoursAbbrev")}
                      </Text>
                      <Text style={styles.kpiLabel}>{t("mttr")}</Text>
                    </View>
                  </View>

                  <View style={styles.card}>
                    <Text style={styles.sectionTitle}>{t("statusDistribution")}</Text>
                    {stats.by_status.map((st, idx) => (
                      <View key={idx} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: COLORS.line }}>
                        <Text style={styles.metaText}>{statusText(st.status)}</Text>
                        <Text style={styles.metaText}>{st.count}</Text>
                      </View>
                    ))}
                  </View>

                  <View style={styles.card}>
                    <Text style={styles.sectionTitle}>{t("topParts")}</Text>
                    {stats.top_parts.length === 0 ? (
                      <Text style={styles.metaText}>{t("noPartsUsed")}</Text>
                    ) : (
                      stats.top_parts.map((pt, idx) => (
                        <View key={idx} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COLORS.line }}>
                          <Text style={styles.cardTitle}>{localizedPartName(pt.name)}</Text>
                          <Text style={styles.metaText}>{pt.total_used}×</Text>
                        </View>
                      ))
                    )}
                  </View>

                  <View style={styles.card}>
                    <Text style={styles.sectionTitle}>{t("failuresBatch")}</Text>
                    {(stats.failures_per_batch || []).length === 0 ? (
                      <Text style={styles.metaText}>{t("noBatchData")}</Text>
                    ) : stats.failures_per_batch.map(batch => (
                      <View key={batch.batch_number} style={styles.batchRow}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.cardTitle}>{batch.batch_number}</Text>
                          <Text style={styles.metaText}>{batch.failed_count}/{batch.terminal_count} {t("terminalPlural")}</Text>
                        </View>
                        <Text style={styles.batchRate}>{batch.rate}%</Text>
                      </View>
                    ))}
                    <Text style={styles.metaText}>{t("mttr")}: {stats.mttr ? `${stats.mttr.days} ${t("days")} (${stats.mttr.completed_repairs} ${t("repairCases")})` : `0 ${t("days")}`}</Text>
                  </View>
                </View>
              )}
            </View>
          ) : activeTab === "Stats" ? (
            <View>
              <Text style={styles.pageTitle}>{t("stats")}</Text>
              <View style={styles.kpiRow}>
                {[
                  { label: t("active"), value: activeRepairCount },
                  { label: t("inRepair"), value: inRepairCount },
                  { label: t("toShip"), value: toShipCount }
                ].map(item => (
                  <View key={item.label} style={styles.kpiCard}>
                    <Text style={styles.kpiValue}>{item.value}</Text>
                    <Text style={styles.kpiLabel}>{item.label}</Text>
                  </View>
                ))}
              </View>
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>{t("recentRepairs")}</Text>
                {repairs.slice(0, 5).map(repair => (
                  <TouchableOpacity key={repair.id} style={styles.batchRow} onPress={() => openRepairDetails(repair.id)}>
                    <Text style={[styles.metaText, { flex: 1 }]}>{repair.model} · {repair.serial_number}</Text>
                    <Text style={[styles.smallLabel, { color: getStatusBadge(repair.status).color }]}>{statusText(repair.status)}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ) : selectedRepair ? (
            <View>
              <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 16 }}>
                <TouchableOpacity onPress={() => setSelectedRepair(null)} style={styles.backBtn}>
                  <Ionicons name="chevron-back" size={20} color={COLORS.ink} />
                </TouchableOpacity>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{selectedRepair.id}</Text>
                  <Text style={styles.metaText}>{selectedRepair.partner_name}</Text>
                </View>
                <View style={[styles.badge, { backgroundColor: getStatusBadge(selectedRepair.status).bg }]}>
                  <Text style={[styles.badgeText, { color: getStatusBadge(selectedRepair.status).color }]}>
                    {statusText(selectedRepair.status)}
                  </Text>
                </View>
              </View>

              {selectedRepair.is_repeat_repair && (
                <View style={styles.alertBanner}>
                  <Ionicons name="warning" size={20} color={COLORS.red} />
                  <View style={{ marginStart: 10, flex: 1 }}>
                    <Text style={[styles.smallLabel, { color: COLORS.red }]}>{repeatCountText(selectedRepair.previous_repair_count || 1)}</Text>
                    <Text style={[styles.smallLabel, { color: COLORS.red }]}>{t("repeatAlert")}</Text>
                  </View>
                </View>
              )}

              <View style={styles.card}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                  <Text style={styles.cardTitle}>{selectedRepair.model}</Text>
                  <View style={[styles.badge, { backgroundColor: selectedRepair.is_under_warranty ? COLORS.greenSoft : COLORS.orangeSoft }]}>
                    <Text style={[styles.badgeText, { color: selectedRepair.is_under_warranty ? COLORS.green : COLORS.orange }]}>
                      {warrantyText(selectedRepair)}
                    </Text>
                  </View>
                </View>
                <Text style={styles.metaText}>{t("serialLabel")}: {selectedRepair.serial_number} • {t("batchLabel")}: {selectedRepair.batch_number || t("notAvailable")}</Text>
                <Text style={styles.metaText}>{t("declaredProblem")}: {catalogText({ id: selectedRepair.reported_problem_id, label: selectedRepair.problem_label }, "problems")}</Text>
                {selectedRepair.photo_url ? (
                  selectedRepair.photo_url.startsWith("data:image/") || selectedRepair.photo_url.startsWith("http")
                    ? <Image source={{ uri: selectedRepair.photo_url }} style={styles.photoPreview} resizeMode="cover" />
                    : <View style={{ flexDirection: "row", alignItems: "center", gap: 5, marginTop: 4 }}><Ionicons name="image-outline" size={14} color={COLORS.blue} /><Text style={styles.smallLabel}>{t("photoAttached")}</Text></View>
                ) : null}
              </View>

              <View style={styles.card}>
                <Text style={styles.sectionTitle}>{t("timeline")}</Text>
                {getTimelineStatuses(selectedRepair).map((status, index, timelineStatuses) => {
                  const event = (selectedRepair.status_history || []).filter(entry => entry.new_status === status).slice(-1)[0];
                  const currentIndex = timelineStatuses.indexOf(selectedRepair.status);
                  const done = Boolean(event) && index < currentIndex;
                  const current = index === currentIndex;
                  return (
                    <View key={status} style={styles.timelineRow}>
                      <View style={styles.timelineTrack}>
                        <View style={[styles.timelineDot, done && styles.timelineDone, current && styles.timelineCurrent]}>
                          <Ionicons
                            name={done ? "checkmark" : WORKFLOW_ICONS[status]}
                            size={done ? 18 : 16}
                            color={done || current ? COLORS.white : COLORS.subtle}
                          />
                        </View>
                        {index < timelineStatuses.length - 1 ? <View style={[styles.timelineLine, done && styles.timelineLineDone]} /> : null}
                      </View>
                      <View style={styles.timelineTextBlock}>
                        <Text style={styles.timelineLabel}>{statusText(status)}</Text>
                        <Text style={styles.timelineOwner}>
                          {roleText(WORKFLOW_OWNERS[status])}{current ? ` · ${t("currentStep")}` : ""}
                        </Text>
                        {done && event ? (
                          <Text style={styles.timelineTimestamp}>
                            {formatDate(event.changed_at, true)} · {actorText(event.changed_by)}
                          </Text>
                        ) : null}
                      </View>
                    </View>
                  );
                })}
              </View>

              {selectedRepair.quote ? (
                <View style={styles.card}>
                  <Text style={styles.sectionTitle}>{t("quote")}</Text>
                  {selectedRepair.quote.parts.map(part => (
                    <Text key={part.part_id} style={styles.metaText}>{catalogText({ id: part.part_id, name: part.name }, "parts")} — {Number(part.price).toFixed(2)} DH</Text>
                  ))}
                  <Text style={styles.metaText}>{t("laborDH")}: {Number(selectedRepair.quote.labor_cost).toFixed(2)} DH</Text>
                  <Text style={styles.quoteTotal}>{t("totalTTC")}: {Number(selectedRepair.quote.total).toFixed(2)} DH</Text>
                  <Text style={styles.metaText}>{t("quoteStateLabel")}: {quoteStatusText(selectedRepair.quote.status)}</Text>
                  <TouchableOpacity style={styles.quoteDocumentButton} onPress={() => setDocumentRepair({ ...selectedRepair, documentType: "quote" })}>
                    <Ionicons name="document-text-outline" size={17} color={COLORS.purple} />
                    <Text style={styles.quoteDocumentButtonText}>{t("viewDocument")}</Text>
                  </TouchableOpacity>
                </View>
              ) : null}
              {["Ready to ship", "Shipped", "Closed"].includes(selectedRepair.status) ? (
                <TouchableOpacity
                  style={[styles.quoteDocumentButton, { alignSelf: "flex-start", marginBottom: 12 }]}
                  onPress={() => setDocumentRepair({ ...selectedRepair, documentType: "shipping" })}
                >
                  <Ionicons name="receipt-outline" size={17} color={COLORS.purple} />
                  <Text style={styles.quoteDocumentButtonText}>{t("viewDocument")}</Text>
                </TouchableOpacity>
              ) : null}

              <View style={styles.card}>
                <Text style={styles.sectionTitle}>{t("role")}: {roleText(user.role)}</Text>

                {user.role === "Reception" && selectedRepair.status === "Submitted" && (
                  <TouchableOpacity style={styles.primaryBtn} onPress={() => handleTransition("Received", false, "receiptConfirmed")}>
                    <Text style={styles.primaryBtnText}>{t("receive")}</Text>
                  </TouchableOpacity>
                )}
                {user.role === "Reception" && selectedRepair.status === "Ready to ship" && (
                  <TouchableOpacity style={styles.primaryBtn} onPress={() => handleTransition("Shipped", false, "terminalShippedToast")}>
                    <Text style={styles.primaryBtnText}>{t("shipTerminal")}</Text>
                  </TouchableOpacity>
                )}

                {user.role === "Technician" && selectedRepair.status === "Received" && (
                  <TouchableOpacity style={styles.primaryBtn} onPress={() => handleTransition("Diagnosing", false, "diagnosisStarted")}>
                    <Text style={styles.primaryBtnText}>{t("startDiagnosis")}</Text>
                  </TouchableOpacity>
                )}

                {user.role === "Technician" && selectedRepair.status === "Diagnosing" && (
                  <View>
                    <View style={{ backgroundColor: selectedRepairUnderWarranty ? COLORS.greenSoft : COLORS.orangeSoft, padding: 10, borderRadius: 10, marginBottom: 12 }}>
                      <Text style={[styles.smallLabel, { color: selectedRepairUnderWarranty ? COLORS.green : COLORS.orange }]}>
                        {forceOutOfWarranty
                          ? `${t("outWarranty")} · ${t("quoteRequired")}`
                          : warrantyText(selectedRepair)}
                      </Text>
                      <Text style={[styles.smallLabel, { color: selectedRepairUnderWarranty ? COLORS.green : COLORS.orange, marginTop: 4 }]}>
                        {selectedRepairUnderWarranty
                          ? t("underWarrantyNote")
                          : t("outWarrantyNote")}
                      </Text>
                    </View>
                    <TouchableOpacity style={styles.forceWarrantyRow} onPress={() => setForceOutOfWarranty(value => !value)}>
                      <Ionicons name={forceOutOfWarranty ? "checkbox" : "square-outline"} size={20} color={forceOutOfWarranty ? COLORS.orange : COLORS.muted} />
                      <Text style={styles.forceWarrantyText}>{t("forceOutWarranty")}</Text>
                    </TouchableOpacity>

                    <Text style={styles.label}>{t("diagnosisNotes")}</Text>
                    <LocalizedTextInput
                      value={diagText}
                      onChangeText={setDiagText}
                      placeholder={t("diagnosisExample")}
                      style={styles.input}
                    />
                    <Text style={styles.label}>{t("replacementParts")}</Text>
                    {metadata.parts.map((pt) => {
                      const active = selectedParts.includes(pt.id);
                      return (
                        <TouchableOpacity
                          key={pt.id}
                          onPress={() => setSelectedParts(active ? selectedParts.filter(id => id !== pt.id) : [...selectedParts, pt.id])}
                          style={[styles.partSelectRow, active && { borderColor: COLORS.blue, backgroundColor: COLORS.blueSoft }]}
                        >
                          <View style={{ flex: 1 }}>
                            <Text style={styles.cardTitle}>{catalogText(pt, "parts")}</Text>
                            {!selectedRepairUnderWarranty ? (
                              <Text style={styles.partPriceText}>{t("unitPrice")}: {Number(pt.price).toFixed(2)} DH</Text>
                            ) : null}
                          </View>
                          <Ionicons name={active ? "checkbox" : "square-outline"} size={18} color={active ? COLORS.blue : COLORS.muted} />
                        </TouchableOpacity>
                      );
                    })}

                    {!selectedRepairUnderWarranty ? (
                      <>
                        <Text style={styles.label}>{t("laborDH")} :</Text>
                        <LocalizedTextInput value={laborCost} onChangeText={setLaborCost} style={styles.input} keyboardType="decimal-pad" />
                        <Text style={styles.quoteTotal}>
                          {t("totalTTC")} : {(selectedParts.reduce((total, id) => {
                            const part = metadata.parts.find(entry => String(entry.id) === String(id));
                            return total + Number(part ? part.price : 0);
                          }, Number(laborCost) || 0)).toFixed(2)} DH
                        </Text>
                      </>
                    ) : null}

                    <View style={{ gap: 8, marginTop: 12 }}>
                      <TouchableOpacity style={styles.quoteSecondaryBtn} onPress={handleSaveDiagnosis}>
                        <Text style={styles.quoteSecondaryText}>{t("saveDiagnosis")}</Text>
                      </TouchableOpacity>
                      {selectedRepairUnderWarranty ? (
                        <TouchableOpacity style={styles.primaryBtn} onPress={() => handleTransition("Repairing", true, "repairStarted")}>
                          <Text style={styles.primaryBtnText}>{t("startRepair")}</Text>
                        </TouchableOpacity>
                      ) : null}
                      {!selectedRepairUnderWarranty && (
                        <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: COLORS.purple }]} onPress={() => handleTransition("Awaiting approval", true, "quoteSubmittedToast")}>
                          <Text style={styles.primaryBtnText}>{t("sendQuote")}</Text>
                        </TouchableOpacity>
                      )}
                      <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: COLORS.muted }]} onPress={() => handleTransition("No fault / scrap", true)}>
                        <Text style={styles.primaryBtnText}>{t("noFault")}</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}

                {user.role === "Technician" && selectedRepair.status === "Repairing" && (
                  <View>
                    <Text style={styles.label}>{t("diagnosisNotes")}</Text>
                    <LocalizedTextInput value={diagText} onChangeText={setDiagText} style={styles.input} />
                    <TouchableOpacity style={styles.quoteSecondaryBtn} onPress={handleSaveDiagnosis}>
                      <Text style={styles.quoteSecondaryText}>{t("saveDiagnosis")}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: COLORS.purple, marginTop: 8 }]} onPress={() => handleTransition("QC check", false, "qcSentToast")}>
                      <Text style={styles.primaryBtnText}>{t("sendToQC")}</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {user.role === "Technician" && selectedRepair.status === "QC check" && (
                  <View style={{ flexDirection: "row", gap: 10 }}>
                    <TouchableOpacity style={[styles.primaryBtn, { flex: 1, backgroundColor: COLORS.green }]} onPress={() => handleTransition("Ready to ship", false, "qcPassedToast")}>
                      <Text style={styles.primaryBtnText}>{t("qcPass")}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.primaryBtn, { flex: 1, backgroundColor: COLORS.red }]} onPress={() => handleTransition("Repairing", false, "qcFailedToast")}>
                      <Text style={styles.primaryBtnText}>{t("qcFail")}</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {user.role === "Technician" && selectedRepair.status === "No fault / scrap" && (
                  <TouchableOpacity style={styles.primaryBtn} onPress={() => handleTransition("Ready to ship", false, "terminalReadyToast")}>
                    <Text style={styles.primaryBtnText}>{t("returnForRepair")}</Text>
                  </TouchableOpacity>
                )}

                {canActOnSelectedRepair && selectedRepair.status === "Awaiting approval" && (
                  <View style={{ flexDirection: "row", gap: 10 }}>
                    <TouchableOpacity style={[styles.primaryBtn, { flex: 1, backgroundColor: COLORS.green }]} onPress={() => performQuoteDecision(selectedRepair.id, "approved")}>
                      <Text style={styles.primaryBtnText}>{t("approve")}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.primaryBtn, { flex: 1, backgroundColor: COLORS.red }]} onPress={() => performQuoteDecision(selectedRepair.id, "rejected")}>
                      <Text style={styles.primaryBtnText}>{t("reject")}</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {user.role === "Reception" && selectedRepair.status === "Shipped" && (
                  <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: COLORS.green }]} onPress={() => handleTransition("Closed", false, "deliveryConfirmedToast")}>
                    <Text style={styles.primaryBtnText}>{t("confirmDelivery")}</Text>
                  </TouchableOpacity>
                )}

                {user.role === "Partner" && selectedRepair.status === "Shipped" && (
                  <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: COLORS.green }]} onPress={() => handleTransition("Closed", false, "deliveryConfirmedToast")}>
                    <Text style={styles.primaryBtnText}>{t("confirmDelivery")}</Text>
                  </TouchableOpacity>
                )}

                {selectedRepair.status === "Closed" && (
                  <Text style={[styles.smallLabel, { color: COLORS.green }]}>{statusText("Closed")}</Text>
                )}
                {!canActOnSelectedRepair && selectedRepair.status !== "Closed" ? (
                  <Text style={styles.waitingText}>
                    {selectedRepair.status === "Awaiting approval"
                      ? t("waitingPartnerApproval")
                      : `${t("waiting")} ${roleText(waitingRole)}`}
                  </Text>
                ) : null}
              </View>

              {selectedRepair.parts_used && selectedRepair.parts_used.length > 0 && (
                <View style={styles.card}>
                  <Text style={styles.sectionTitle}>{t("replacedParts")}</Text>
                  {selectedRepair.parts_used.map((p, i) => (
                    <Text key={i} style={styles.metaText}>• {localizedPartName(p.name)} (×{p.quantity})</Text>
                  ))}
                </View>
              )}

              <View style={styles.card}>
                <Text style={styles.sectionTitle}>{t("history")}</Text>
                {selectedRepair.status_history && selectedRepair.status_history.map((h, i) => (
                  <View key={i} style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COLORS.line }}>
                    <Text style={styles.cardTitle}>
                      {h.old_status ? `${statusText(h.old_status)} → ` : ""}{statusText(h.new_status)}
                    </Text>
                    <Text style={styles.smallLabel}>
                      {t("by")} {actorText(h.changed_by)} • {formatDate(h.changed_at, true)}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          ) : activeTab === "Home" ? (
            <View>
              <Text style={styles.pageTitle}>{t("home")}</Text>
              {["Manager", "Technician"].includes(user.role) ? (
                <View style={styles.kpiRow}>
                  {[
                    { label: t("active"), value: activeRepairCount },
                    { label: t("inRepair"), value: inRepairCount },
                    { label: t("toShip"), value: toShipCount }
                  ].map(item => (
                    <View key={item.label} style={styles.kpiCard}>
                      <Text style={styles.kpiValue}>{item.value}</Text>
                      <Text style={styles.kpiLabel}>{item.label}</Text>
                    </View>
                  ))}
                </View>
              ) : (
                <View style={styles.card}>
                  <Text style={styles.sectionTitle}>{user.role === "Partner" ? t("myAccount") : t("activeRepairs")}</Text>
                  <Text style={styles.metaText}>{user.name} · {activeRepairCount} {t("active").toLowerCase()}</Text>
                  {user.role === "Partner" ? (
                    <TouchableOpacity style={[styles.primaryBtn, { marginTop: 12 }]} onPress={() => setActiveTab("Requests")}>
                      <Text style={styles.primaryBtnText}>{t("requests")}</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              )}
              <View style={styles.card}>
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                  <Text style={styles.sectionTitle}>{t("recentRepairs")}</Text>
                  <TouchableOpacity onPress={() => setActiveTab("Repairs")}>
                    <Text style={styles.linkButtonText}>{t("openRepairs")}</Text>
                  </TouchableOpacity>
                </View>
                {repairs.slice(0, 4).map(repair => (
                  <TouchableOpacity key={repair.id} style={styles.batchRow} onPress={() => openRepairDetails(repair.id)}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cardTitle}>{repair.model}</Text>
                      <Text style={styles.metaText}>{repair.serial_number} · {repair.partner_name}</Text>
                    </View>
                    <Text style={[styles.smallLabel, { color: getStatusBadge(repair.status).color }]}>{statusText(repair.status)}</Text>
                  </TouchableOpacity>
                ))}
                {repairs.length === 0 ? <Text style={styles.emptyText}>{t("noRepairs")}</Text> : null}
              </View>
            </View>
          ) : activeTab === "Requests" && user.role === "Partner" ? (
            <View>
              <Text style={styles.pageTitle}>{t("requests")}</Text>
              <TouchableOpacity
                style={[styles.primaryBtn, { marginTop: 12, marginBottom: 20 }]}
                onPress={() => setReqModal(true)}
              >
                <Text style={styles.primaryBtnText}>+ {t("newRequest")}</Text>
              </TouchableOpacity>
              {partnerRequests.length === 0 ? (
                <Text style={styles.emptyText}>{t("noRequests")}</Text>
              ) : partnerRequests.map(request => {
                const latestRepair = request.repairs[0];
                return (
                  <TouchableOpacity key={request.id} style={[styles.card, styles.partnerRequestCard]} onPress={() => openRepairDetails(latestRepair.id)}>
                    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                      <Text style={styles.cardTitle}>{request.id}</Text>
                      <View style={[styles.badge, { backgroundColor: getStatusBadge(latestRepair.status).bg }]}>
                        <Text style={[styles.badgeText, { color: getStatusBadge(latestRepair.status).color }]}>{statusText(latestRepair.status)}</Text>
                      </View>
                    </View>
                    <Text style={styles.metaText}>{formatText("terminalCount", {
                      count: request.repairs.length,
                      unit: request.repairs.length === 1 ? t("terminalSingular") : t("terminalPlural")
                    })}</Text>
                    <Text style={styles.metaText}>{latestRepair.model} · {latestRepair.serial_number}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : activeTab === "Settings" ? (
            <View>
              <Text style={styles.pageTitle}>{t("settings")}</Text>
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>{t("myAccount")}</Text>
                <Text style={styles.metaText}>{user.name}</Text>
                <Text style={styles.metaText}>{user.email}</Text>
                <Text style={styles.metaText}>{t("role")}: {roleText(user.role)}</Text>
              </View>
              <TouchableOpacity style={styles.quoteSecondaryBtn} onPress={handleLogout}>
                <Text style={styles.quoteSecondaryText}>{t("logOut")}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View>
              <View style={styles.searchBox}>
                <Ionicons name="search" size={18} color={COLORS.muted} />
                <LocalizedTextInput
                  value={search}
                  onChangeText={setSearch}
                  placeholder={t("search")}
                  style={{ flex: 1, marginStart: 10, height: 48, paddingVertical: 0, fontSize: 14 }}
                />
              </View>

              <Text style={styles.sectionTitle}>{t("activeRepairs")} • {activeRepairCount}</Text>

              {["Manager", "Technician"].includes(user.role) ? <View style={styles.kpiRow}>
                {[
                  { label: t("active"), value: activeRepairCount },
                  { label: t("inRepair"), value: inRepairCount },
                  { label: t("toShip"), value: toShipCount }
                ].map(item => (
                  <View key={item.label} style={styles.kpiCard}>
                    <Text style={styles.kpiValue}>{item.value}</Text>
                    <Text style={styles.kpiLabel}>{item.label}</Text>
                  </View>
                ))}
              </View> : null}

              {user.role === "Reception" ? (
                <View style={styles.card}>
                  <Text style={styles.sectionTitle}>{t("managerImport")}</Text>
                  {[
                    ["defective", t("importDefective")],
                    ["total-faulty", t("importFaultyTotal")],
                    ["repaired", t("importRepaired")]
                  ].map(([format, label]) => (
                    <TouchableOpacity key={format} style={[styles.importButton, { marginTop: 6 }]} onPress={() => { setExcelFormat(format); setImportModal(true); }}>
                      <Ionicons name="cloud-upload-outline" size={16} color={COLORS.blue} />
                      <Text style={styles.importButtonText}>{label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              ) : null}

              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
                {["All", ...WORKFLOW_STATUSES].map((st) => (
                  <TouchableOpacity
                    key={st}
                    onPress={() => setStatusFilter(st)}
                    style={[styles.filterChip, statusFilter === st && { backgroundColor: COLORS.ink, borderColor: COLORS.ink }]}
                  >
                    <Text style={[styles.filterText, statusFilter === st && { color: COLORS.white }]}>{st === "All" ? t("all") : statusText(st)}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {filteredRepairs.length === 0 ? (
                <Text style={styles.emptyText}>{t("noRepairs")}</Text>
              ) : (
                filteredRepairs.map((r) => {
                  const expanded = expandedRepairId === r.id;
                  const cardCanAct = canActForRole(user.role, r.status, r, user.partner_id);
                  const cardAction = {
                    Submitted: t("receive"),
                    Received: t("startDiagnosis"),
                    Diagnosing: r.is_under_warranty ? t("startRepair") : t("createQuote"),
                    "Awaiting approval": t("approve"),
                    Repairing: t("sendToQC"),
                    "QC check": t("qcPass"),
                    "No fault / scrap": t("returnForRepair"),
                    "Ready to ship": t("shipTerminal"),
                    Shipped: t("confirmDelivery"),
                  }[r.status];
                  const cardWaitingRole = WORKFLOW_WAITING_ON[r.status];
                  return (
                    <View key={r.id} style={styles.card}>
                      <TouchableOpacity onPress={() => setExpandedRepairId(expanded ? null : r.id)} accessibilityRole="button">
                        <View style={styles.repairCardHeader}>
                          <View style={styles.terminalIcon}>
                            <Ionicons name="calculator-outline" size={23} color={COLORS.white} />
                          </View>
                          <View style={{ flex: 1, marginStart: 10 }}>
                            <Text style={styles.cardTitle}>{r.model}</Text>
                            <Text
                              style={styles.metaText}
                              onPress={(event) => {
                                event.stopPropagation();
                                setTermSerialQuery(r.serial_number);
                                setActiveTab("Terminals");
                                handleSearchTerminal(r.serial_number);
                              }}
                            >{t("serialLabel")}: {r.serial_number} · {r.partner_name}</Text>
                            <Text style={styles.repairWarrantyText}>{warrantyText(r)}</Text>
                          </View>
                          <View style={{ alignItems: "flex-end" }}>
                            <View style={[styles.badge, { backgroundColor: getStatusBadge(r.status).bg }]}>
                              <Text style={[styles.badgeText, { color: getStatusBadge(r.status).color }]}>{statusText(r.status)}</Text>
                            </View>
                            <Ionicons name={expanded ? "chevron-up" : "chevron-down"} size={16} color={COLORS.muted} style={{ marginTop: 7 }} />
                          </View>
                        </View>
                      </TouchableOpacity>
                      {r.is_repeat_repair ? (
                        <View style={styles.repeatPill}>
                          <Ionicons name="warning" size={14} color={COLORS.red} />
                          <Text style={styles.repeatPillText}>{repeatCountText(r.previous_repair_count || 1)}</Text>
                        </View>
                      ) : null}
                      {expanded ? (
                        <View style={styles.expandedRepair}>
                          <Text style={styles.metaText}>{catalogText({ id: r.reported_problem_id, label: r.problem_label }, "problems")} • {t("batchLabel")} {r.batch_number || t("notAvailable")}</Text>
                          {r.quote ? (
                            <View style={styles.quoteSummary}>
                              <Text style={styles.sectionTitle}>{t("quote")}</Text>
                              {r.quote.parts.map(part => <Text key={part.part_id} style={styles.metaText}>{catalogText({ id: part.part_id, name: part.name }, "parts")} — {Number(part.price).toFixed(2)} DH</Text>)}
                              <Text style={styles.metaText}>{t("laborDH")}: {Number(r.quote.labor_cost).toFixed(2)} DH</Text>
                              <Text style={styles.quoteTotal}>{t("totalTTC")}: {Number(r.quote.total).toFixed(2)} DH</Text>
                              <TouchableOpacity style={styles.quoteDocumentButton} onPress={() => openRepairDetails(r.id).then(() => setDocumentRepair({ ...r, documentType: "quote" }))}>
                                <Ionicons name="document-text-outline" size={16} color={COLORS.purple} />
                                <Text style={styles.quoteDocumentButtonText}>{t("viewDocument")}</Text>
                              </TouchableOpacity>
                            </View>
                          ) : null}
                          {["Ready to ship", "Shipped", "Closed"].includes(r.status) ? (
                            <TouchableOpacity style={styles.quoteDocumentButton} onPress={() => setDocumentRepair({ ...r, documentType: "shipping" })}>
                              <Ionicons name="receipt-outline" size={16} color={COLORS.purple} />
                              <Text style={styles.quoteDocumentButtonText}>{t("viewDocument")}</Text>
                            </TouchableOpacity>
                          ) : null}
                          <View style={styles.miniTimeline}>
                            {getTimelineStatuses(r).map((status, index, timelineStatuses) => {
                              const event = (r.status_history || []).filter(entry => entry.new_status === status).slice(-1)[0];
                              const timelineCurrentIndex = timelineStatuses.indexOf(r.status);
                              const done = Boolean(event) && index < timelineCurrentIndex;
                              const current = index === timelineCurrentIndex;
                              return (
                                <View key={status} style={styles.miniTimelineItem}>
                                  <View style={styles.timelineTrack}>
                                    <View style={[styles.timelineDot, done && styles.timelineDone, current && styles.timelineCurrent]}>
                                      <Ionicons
                                        name={done ? "checkmark" : WORKFLOW_ICONS[status]}
                                        size={done ? 18 : 16}
                                        color={done || current ? COLORS.white : COLORS.subtle}
                                      />
                                    </View>
                                    {index < timelineStatuses.length - 1 ? <View style={[styles.timelineLine, done && styles.timelineLineDone]} /> : null}
                                  </View>
                                  <View style={styles.timelineTextBlock}>
                                    <Text style={styles.timelineLabel}>{statusText(status)}</Text>
                                    <Text style={styles.timelineOwner}>
                                      {roleText(WORKFLOW_OWNERS[status])}{current ? ` · ${t("currentStep")}` : ""}
                                    </Text>
                                    {done && event ? (
                                      <Text style={styles.timelineTimestamp}>
                                        {formatDate(event.changed_at, true)} · {actorText(event.changed_by)}
                                      </Text>
                                    ) : null}
                                  </View>
                                </View>
                              );
                            })}
                          </View>
                          <View style={styles.cardActionBar}>
                            <TouchableOpacity style={styles.cardScanBtn} accessibilityLabel={t("scan")} onPress={handleOpenScanner}>
                              <Ionicons name="barcode-outline" size={20} color={COLORS.ink} />
                            </TouchableOpacity>
                            {cardCanAct && r.status === "Awaiting approval" ? (
                              <View style={styles.cardQuoteActions}>
                                <TouchableOpacity style={styles.cardPrimaryBtn} onPress={() => performQuoteDecision(r.id, "approved")}>
                                  <Text style={styles.cardPrimaryText}>{t("approve")}</Text>
                                </TouchableOpacity>
                                <TouchableOpacity style={styles.quoteRejectBtn} onPress={() => performQuoteDecision(r.id, "rejected")}>
                                  <Text style={styles.quoteRejectText}>{t("reject")}</Text>
                                </TouchableOpacity>
                              </View>
                            ) : cardCanAct && ["Diagnosing", "Repairing"].includes(r.status) ? (
                              <View style={styles.cardQuoteActions}>
                                <TouchableOpacity style={styles.quoteSecondaryBtn} onPress={() => openRepairDetails(r.id)}>
                                  <Text style={styles.quoteSecondaryText}>{t("saveDiagnosis")}</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                  style={[styles.cardPrimaryBtn, r.status === "Diagnosing" && r.is_under_warranty && !r.technician_diagnosis && styles.cardPrimaryDisabled]}
                                  disabled={r.status === "Diagnosing" && r.is_under_warranty && !r.technician_diagnosis}
                                  onPress={() => {
                                    if (r.status === "Repairing") {
                                      performTransition(r.id, "QC check", {}, "qcSentToast");
                                    } else if (!r.is_under_warranty || !r.technician_diagnosis) {
                                      openRepairDetails(r.id);
                                    } else {
                                      performTransition(r.id, "Repairing", {
                                        diagnosis: r.technician_diagnosis,
                                        part_ids: r.diagnosis_part_ids || []
                                      }, "repairStarted");
                                    }
                                  }}
                                >
                                  <Text style={styles.cardPrimaryText}>{r.status === "Repairing" ? t("sendToQC") : r.is_under_warranty ? t("startRepair") : t("createQuote")}</Text>
                                </TouchableOpacity>
                              </View>
                            ) : cardCanAct && r.status === "QC check" ? (
                              <View style={styles.cardQuoteActions}>
                                <TouchableOpacity style={styles.quoteSecondaryBtn} onPress={() => performTransition(r.id, "Repairing", {}, "qcFailedToast")}>
                                  <Text style={styles.quoteSecondaryText}>{t("qcFail")}</Text>
                                </TouchableOpacity>
                                <TouchableOpacity style={styles.cardPrimaryBtn} onPress={() => performTransition(r.id, "Ready to ship", {}, "qcPassedToast")}>
                                  <Text style={styles.cardPrimaryText}>{t("qcPass")}</Text>
                                </TouchableOpacity>
                              </View>
                            ) : cardCanAct ? (
                              <TouchableOpacity
                                style={styles.cardPrimaryBtn}
                                onPress={() => {
                                  const transitions = {
                                    Submitted: ["Received", "receiptConfirmed"],
                                    Received: ["Diagnosing", "diagnosisStarted"],
                                    "No fault / scrap": ["Ready to ship", "terminalReadyToast"],
                                    "Ready to ship": ["Shipped", "terminalShippedToast"],
                                    Shipped: ["Closed", "deliveryConfirmedToast"]
                                  };
                                  const [nextStatus, label] = transitions[r.status] || [];
                                  if (nextStatus) performTransition(r.id, nextStatus, {}, label);
                                  else openRepairDetails(r.id);
                                }}
                              >
                                <Text style={styles.cardPrimaryText}>{cardAction || t("openActions")}</Text>
                              </TouchableOpacity>
                            ) : r.status === "Closed" ? (
                              <View style={styles.cardWaiting}>
                                <Text style={styles.cardWaitingText}>{statusText(r.status)}</Text>
                              </View>
                            ) : (
                              <View style={styles.cardWaiting}>
                                <Text style={styles.cardWaitingText}>
                                  {r.status === "Awaiting approval"
                                    ? t("waitingPartnerApproval")
                                    : `${t("waiting")} ${roleText(cardWaitingRole)}`}
                                </Text>
                              </View>
                            )}
                          </View>
                        </View>
                      ) : null}
                    </View>
                  );
                })
              )}
            </View>
          )}
        </ScrollView>

        {user.role === "Partner" && !selectedRepair && activeTab === "Repairs" && (
          <TouchableOpacity style={styles.fabBtn} onPress={() => setReqModal(true)}>
            <Ionicons name="add" size={26} color={COLORS.white} />
          </TouchableOpacity>
        )}

        <Modal visible={scannerOpen} transparent animationType="fade" onRequestClose={() => setScannerOpen(false)}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                <Text style={styles.modalTitle}>{t("scan")}</Text>
                <TouchableOpacity onPress={() => setScannerOpen(false)}>
                  <Ionicons name="close" size={22} color={COLORS.ink} />
                </TouchableOpacity>
              </View>
              <View style={styles.scannerPreview}>
                {cameraPermission && cameraPermission.granted ? (
                  <CameraView
                    style={styles.scannerCamera}
                    facing="back"
                    barcodeScannerSettings={{ barcodeTypes: ["qr", "code128", "ean13", "code39"] }}
                    onBarcodeScanned={scannerScanned ? undefined : handleBarcodeScanned}
                  />
                ) : (
                  <View style={{ alignItems: "center", justifyContent: "center", flex: 1, padding: 18 }}>
                    <Text style={{ color: COLORS.white, textAlign: "center", marginBottom: 10 }}>{scannerError || t("cameraPermission")}</Text>
                    <TouchableOpacity style={styles.primaryBtn} onPress={async () => {
                      try {
                        const permission = await requestCameraPermission();
                        if (!permission.granted) setScannerError(t("cameraPermissionDenied"));
                      } catch (error) {
                        setScannerError(t("cameraUnavailable"));
                      }
                    }}>
                      <Text style={styles.primaryBtnText}>{t("enableCamera")}</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
              {scannerError ? <Text style={styles.metaText}>{scannerError}</Text> : null}
              <LocalizedTextInput
                value={termSerialQuery}
                onChangeText={setTermSerialQuery}
                placeholder={t("serial")}
                style={styles.input}
                autoCapitalize="characters"
              />
              <TouchableOpacity style={styles.primaryBtn} onPress={() => {
                const serial = termSerialQuery.trim();
                if (!serial) return;
                setScannerOpen(false);
                if (scannerRequestIndex !== null) {
                  setReqItems(current => current.map((item, index) =>
                    index === scannerRequestIndex ? { ...item, serial_number: serial } : item
                  ));
                } else {
                  setActiveTab("Terminals");
                  handleSearchTerminal(serial);
                }
              }}>
                <Text style={styles.primaryBtnText}>{t("search")}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        <Modal visible={importModal} transparent animationType="slide" onRequestClose={() => setImportModal(false)}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                <Text style={styles.modalTitle}>{t("managerImport")}</Text>
                <TouchableOpacity onPress={() => setImportModal(false)}>
                  <Ionicons name="close" size={22} color={COLORS.ink} />
                </TouchableOpacity>
              </View>
              {importReport ? (
                <View style={styles.importReport}>
                  <Text style={styles.sectionTitle}>{t("importReport")}</Text>
                  <Text style={styles.metaText}>{t("reportRows")}: {importReport.rows} • {t("reportImported")}: {importReport.imported}</Text>
                  <Text style={styles.metaText}>{t("reportNewTerminals")}: {importReport.terminals_created} • {t("reportRepeats")}: {importReport.repeats}</Text>
                  <Text style={styles.metaText}>{t("reportNewProblems")}: {importReport.problems_created} • {t("reportNewParts")}: {importReport.parts_created}</Text>
                  <Text style={styles.metaText}>{t("reportSkipped")}: {importReport.skipped}</Text>
                </View>
              ) : null}
              {[
                ["defective", t("importDefective")],
                ["total-faulty", t("importFaultyTotal")],
                ["repaired", t("importRepaired")]
              ].map(([format, label]) => (
                <TouchableOpacity key={format} style={[styles.importButton, { marginTop: 8 }]} onPress={() => {
                  setExcelFormat(format);
                  setImportReport(null);
                  handleExcelUpload(format);
                }}>
                  <Ionicons name="document-attach-outline" size={18} color={COLORS.blue} />
                  <Text style={styles.importButtonText}>{label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </Modal>

        {/* MODAL NOUVELLE DEMANDE MULTI-TPE */}
        <Modal visible={reqModal} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { maxHeight: "85%" }]}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <Text style={styles.modalTitle}>{t("newRequestTitle")}</Text>
                <TouchableOpacity onPress={() => setReqModal(false)}>
                  <Ionicons name="close" size={22} color={COLORS.ink} />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false}>
                {reqItems.map((item, idx) => {
                  const matchedTerminal = getRequestTerminal(item);
                  const requestWarranty = getRequestWarranty(item);
                  const terminalSuggestions = allTerminals.filter(terminal =>
                    !item.serial_number.trim() ||
                    terminal.serial_number.toLowerCase().includes(item.serial_number.trim().toLowerCase())
                  ).slice(0, 6);
                  return (
                  <View key={idx} style={styles.requestTerminalCard}>
                    <Text style={styles.cardTitle}>{formatText("terminalNumber", { number: idx + 1 })}</Text>
                    <View style={styles.searchRow}>
                      <LocalizedTextInput
                        value={item.serial_number}
                        onChangeText={(val) => {
                          const knownTerminal = allTerminals.find(terminal =>
                            terminal.serial_number.toLowerCase() === val.trim().toLowerCase()
                          );
                          updateReqItem(idx, {
                            serial_number: val,
                            ...(knownTerminal ? {
                              model: knownTerminal.model,
                              batch_number: knownTerminal.batch_number,
                              purchase_date: knownTerminal.purchase_date
                            } : {})
                          });
                        }}
                        onFocus={() => setReqSerialFocused(idx)}
                        placeholder={t("serialPlaceholder")}
                        style={[styles.input, { flex: 1, marginBottom: 0 }]}
                        autoCapitalize="characters"
                      />
                      <TouchableOpacity style={styles.scanBtn} accessibilityLabel={t("scan")} onPress={() => handleOpenScanner(idx)}>
                        <Ionicons name="barcode-outline" size={20} color={COLORS.white} />
                      </TouchableOpacity>
                    </View>
                    {reqSerialFocused === idx && terminalSuggestions.length > 0 ? (
                      <View style={styles.terminalSuggestions}>
                        {terminalSuggestions.map(terminal => (
                          <TouchableOpacity
                            key={terminal.serial_number}
                            style={styles.terminalSuggestion}
                            onPress={() => {
                              updateReqItem(idx, {
                                serial_number: terminal.serial_number,
                                model: terminal.model,
                                batch_number: terminal.batch_number,
                                purchase_date: terminal.purchase_date
                              });
                              setReqSerialFocused(null);
                            }}
                          >
                            <Text style={styles.terminalSuggestionSerial}>{terminal.serial_number}</Text>
                            <Text style={styles.terminalSuggestionModel}>{terminal.model}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    ) : null}
                    {matchedTerminal ? (
                      <View style={styles.requestTerminalSummary}>
                        <Text style={styles.terminalSuggestionSerial}>{matchedTerminal.model}</Text>
                        <Text style={styles.metaText}>{t("batchLabel")}: {matchedTerminal.batch_number || t("notAvailable")}</Text>
                        <Text style={styles.metaText}>{t("warrantyEnd")}: {requestWarranty && requestWarranty.endDate}</Text>
                        {requestWarranty ? (
                          <Text style={[styles.requestWarrantyBadge, { color: requestWarranty.isUnderWarranty ? COLORS.green : COLORS.red }]}>
                            {requestWarranty.isUnderWarranty
                              ? `${t("warranty")} • ${t("daysRemaining")}: ${requestWarranty.days}`
                              : `${t("outWarranty")} • ${t("daysExpired")}: ${Math.abs(requestWarranty.days)} — ${t("quoteRequired")}`}
                          </Text>
                        ) : null}
                      </View>
                    ) : item.serial_number.trim() ? (
                      <View style={styles.newTerminalFields}>
                        <Text style={styles.label}>{t("newTerminal")}</Text>
                        <LocalizedTextInput
                          value={item.model}
                          onChangeText={value => updateReqItem(idx, { model: value })}
                          placeholder={t("model")}
                          style={styles.input}
                        />
                        <LocalizedTextInput
                          value={item.batch_number}
                          onChangeText={value => updateReqItem(idx, { batch_number: value })}
                          placeholder={t("batch")}
                          style={styles.input}
                        />
                        <LocalizedTextInput
                          value={item.purchase_date}
                          onChangeText={value => updateReqItem(idx, { purchase_date: value })}
                          placeholder={t("purchaseDate")}
                          style={styles.input}
                        />
                        {requestWarranty ? (
                          <Text style={[styles.requestWarrantyBadge, { color: requestWarranty.isUnderWarranty ? COLORS.green : COLORS.red }]}>
                            {t("warrantyEnd")}: {requestWarranty.endDate} · {requestWarranty.isUnderWarranty
                              ? `${t("warranty")} • ${requestWarranty.days} ${t("daysRemaining")}`
                              : `${t("outWarranty")} • ${Math.abs(requestWarranty.days)} ${t("daysExpired")} — ${t("quoteRequired")}`}
                          </Text>
                        ) : null}
                      </View>
                    ) : null}
                    <Text style={styles.label}>{t("standardProblem")}</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
                      {metadata.problems.map((pb) => (
                        <TouchableOpacity
                          key={pb.id}
                          onPress={() => updateReqItem(idx, { problem_id: pb.id })}
                          style={[styles.filterChip, item.problem_id === pb.id && { backgroundColor: COLORS.blue, borderColor: COLORS.blue }]}
                        >
                          <Text style={[styles.filterText, item.problem_id === pb.id && { color: COLORS.white }]}>{catalogText(pb, "problems")}</Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                    <LocalizedTextInput
                      value={item.photo_url && !item.photo_url.startsWith("data:") ? item.photo_url : ""}
                      onChangeText={val => updateReqItem(idx, { photo_url: val })}
                      placeholder={t("photoProofPlaceholder")}
                      style={styles.input}
                      autoCapitalize="none"
                    />
                    <TouchableOpacity style={styles.importButton} onPress={() => handlePickPhoto(idx)}>
                      <Ionicons name="image-outline" size={16} color={COLORS.blue} />
                      <Text style={styles.importButtonText}>{t("choosePhoto")}</Text>
                    </TouchableOpacity>
                    {item.photo_url && item.photo_url.startsWith("data:") ? (
                      <Image source={{ uri: item.photo_url }} style={styles.photoPreview} resizeMode="cover" />
                    ) : null}
                  </View>
                  );
                })}

                <TouchableOpacity
                  onPress={() => setReqItems([...reqItems, { serial_number: "", model: "", batch_number: "BATCH-2026-A", purchase_date: new Date().toISOString().slice(0, 10), problem_id: 1, photo_url: "" }])}
                  style={{ padding: 10, alignItems: "center", marginBottom: 12 }}
                >
                  <Text style={styles.linkButtonText}>+ {t("addTerminal")}</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.primaryBtn} onPress={handleCreateRequest}>
                  <Text style={styles.primaryBtnText}>
                    {t("sendRequest")} ({formatText("terminalCount", {
                      count: reqItems.length,
                      unit: reqItems.length === 1 ? t("terminalSingular") : t("terminalPlural")
                    })})
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            </View>
          </View>
        </Modal>

        {/* MODAL NOTIFICATIONS INTERNES */}
        <Modal visible={notifModal} transparent animationType="fade" onRequestClose={() => setNotifModal(false)}>
          <View style={styles.notificationsOverlay}>
            <TouchableOpacity
              style={styles.notificationsBackdrop}
              activeOpacity={1}
              onPress={() => setNotifModal(false)}
              accessibilityLabel={t("close")}
            />
            <View style={styles.notificationsPopover}>
              <View style={styles.notificationsHeader}>
                <Text style={styles.notificationsTitle}>
                  {t("notifications")} ({notificationsList.length})
                </Text>
                <View style={styles.notificationsHeaderActions}>
                  {unreadNotificationCount > 0 ? (
                    <TouchableOpacity onPress={markAllNotificationsRead}>
                      <Text style={styles.notificationsMarkRead}>{t("markAllRead")}</Text>
                    </TouchableOpacity>
                  ) : null}
                  <TouchableOpacity onPress={() => setNotifModal(false)} accessibilityLabel={t("close")}>
                    <Ionicons name="close" size={22} color={COLORS.ink} />
                  </TouchableOpacity>
                </View>
              </View>

              <ScrollView style={styles.notificationsScroll} showsVerticalScrollIndicator={false}>
                {notificationsList.length === 0 ? (
                  <Text style={styles.notificationsEmpty}>{t("noNotifications")}</Text>
                ) : (
                  notificationsList.map(n => {
                    const copy = notificationCopy(n);
                    return (
                      <TouchableOpacity key={n.id} style={styles.notificationRow} onPress={() => openNotification(n)}>
                        <View style={[styles.notificationDot, n.is_read && styles.notificationDotRead]} />
                        <View style={styles.notificationCopy}>
                          <Text style={styles.notificationItemTitle}>{copy.title}</Text>
                          <Text style={styles.notificationItemMessage}>{copy.message}</Text>
                          <Text style={styles.notificationItemMeta}>{n.serial_number} · {n.repair_id}</Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })
                )}
              </ScrollView>
            </View>
          </View>
        </Modal>

        <Modal visible={Boolean(documentRepair)} transparent animationType="fade" onRequestClose={() => setDocumentRepair(null)}>
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, styles.officialDocument]}>
              <View style={styles.documentHeader}>
                <View>
                  <Text style={styles.documentBrand}>FEITIAN TECHNOLOGIES</Text>
                  <Text style={styles.documentSubtitle}>POS Care</Text>
                </View>
                <TouchableOpacity onPress={() => setDocumentRepair(null)}>
                  <Ionicons name="close" size={22} color={COLORS.ink} />
                </TouchableOpacity>
              </View>
              <Text style={styles.documentTitle}>
                {documentRepair && documentRepair.documentType === "quote" ? t("quoteDocument") : t("shippingDocument")}
              </Text>
              {documentRepair ? (
                <View>
                  <Text style={styles.documentMeta}>{t("documentNumber")}: {documentRepair.id}</Text>
                  <Text style={styles.documentMeta}>{t("serialLabel")}: {documentRepair.serial_number}</Text>
                  <Text style={styles.documentMeta}>{documentRepair.model} · {documentRepair.partner_name}</Text>
                  {documentRepair.documentType === "quote" && documentRepair.quote ? (
                    <View style={styles.documentLines}>
                      {documentRepair.quote.parts.map(part => (
                        <View key={part.part_id} style={styles.documentLine}>
                          <Text style={styles.documentLineName}>{catalogText({ id: part.part_id, name: part.name }, "parts")}</Text>
                          <Text style={styles.documentLinePrice}>{Number(part.price).toFixed(2)} DH</Text>
                        </View>
                      ))}
                      <View style={styles.documentLine}>
                        <Text style={styles.documentLineName}>{t("laborDH")}</Text>
                        <Text style={styles.documentLinePrice}>{Number(documentRepair.quote.labor_cost).toFixed(2)} DH</Text>
                      </View>
                      <View style={[styles.documentLine, styles.documentTotalLine]}>
                        <Text style={styles.documentTotalText}>{t("totalTTC")}</Text>
                        <Text style={styles.documentTotalText}>{Number(documentRepair.quote.total).toFixed(2)} DH</Text>
                      </View>
                      <Text style={styles.documentMeta}>{t("quoteStateLabel")}: {quoteStatusText(documentRepair.quote.status)}</Text>
                    </View>
                  ) : (
                    <View style={styles.documentLines}>
                      <Text style={styles.documentMeta}>{t("batchLabel")}: {documentRepair.batch_number || t("notAvailable")}</Text>
                      <Text style={styles.documentMeta}>{t("status")}: {statusText(documentRepair.status)}</Text>
                      <Text style={styles.documentMeta}>
                        {t("warrantyEndLabel")}: {documentRepair.warranty_end_date ? formatDate(documentRepair.warranty_end_date) : t("notAvailable")}
                      </Text>
                      <Text style={styles.documentMeta}>
                        {t("date")}: {formatDate(new Date())}
                      </Text>
                    </View>
                  )}
                </View>
              ) : null}
            </View>
          </View>
        </Modal>

        {toast ? (
          <TouchableOpacity style={styles.toastPill} onPress={() => setToast("")} accessibilityRole="alert">
            <Text style={styles.toastText}>{toast}</Text>
          </TouchableOpacity>
        ) : null}

        <View style={styles.bottomNav}>
          <TouchableOpacity style={styles.navItem} onPress={() => { setActiveTab("Home"); setSelectedRepair(null); }}>
            <Ionicons name="home-outline" size={20} color={activeTab === "Home" ? COLORS.purple : COLORS.muted} />
            <Text style={[styles.navLabel, activeTab === "Home" && { color: COLORS.purple }]}>{t("home")}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.navItem} onPress={() => { setActiveTab("Repairs"); setSelectedRepair(null); }}>
            <Ionicons name="clipboard-outline" size={20} color={activeTab === "Repairs" ? COLORS.purple : COLORS.muted} />
            <Text style={[styles.navLabel, activeTab === "Repairs" && { color: COLORS.purple }]}>{t("repairs")}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.navItem}
            onPress={() => { setActiveTab(user.role === "Partner" ? "Requests" : "Stats"); setSelectedRepair(null); }}
          >
            <Ionicons
              name="bar-chart-outline"
              size={20}
              color={activeTab === "Stats" || activeTab === "Requests" ? COLORS.purple : COLORS.muted}
            />
            <Text style={[styles.navLabel, (activeTab === "Stats" || activeTab === "Requests") && { color: COLORS.purple }]}>
              {user.role === "Partner" ? t("requests") : t("stats")}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.navItem} onPress={() => { setActiveTab("Settings"); setSelectedRepair(null); }}>
            <Ionicons name="settings-outline" size={20} color={activeTab === "Settings" ? COLORS.purple : COLORS.muted} />
            <Text style={[styles.navLabel, activeTab === "Settings" && { color: COLORS.purple }]}>{t("settings")}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
    </LanguageContext.Provider>
  );
}

const styles = StyleSheet.create({
  phoneWrapper: { flex: 1, backgroundColor: COLORS.bg, justifyContent: "center", alignItems: "center" },
  loginScroll: { width: "100%", maxWidth: 430, maxHeight: 900, backgroundColor: COLORS.bg },
  loginContent: { flexGrow: 1, justifyContent: "center", padding: 24 },
  container: { width: "100%", maxWidth: 430, height: "100%", maxHeight: 900, backgroundColor: COLORS.bg, overflow: "hidden", position: "relative" },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12, backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.line, shadowColor: COLORS.ink, shadowOpacity: 0.04, shadowRadius: 8, elevation: 2 },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 10 },
  notificationButton: { width: 48, height: 48, borderRadius: 14, backgroundColor: COLORS.neutralBg, alignItems: "center", justifyContent: "center" },
  notificationBadge: { position: "absolute", right: -4, top: -4, minWidth: 17, height: 17, borderRadius: 9, backgroundColor: COLORS.red, alignItems: "center", justifyContent: "center", paddingHorizontal: 3 },
  notificationBadgeText: { ...TYPOGRAPHY.small, color: COLORS.white, fontWeight: "700" },
  notificationsOverlay: { flex: 1, alignItems: "flex-end", backgroundColor: "rgba(15, 23, 42, 0.2)" },
  notificationsBackdrop: { ...StyleSheet.absoluteFillObject },
  notificationsPopover: {
    position: "absolute", top: 72, right: 16, width: "88%", maxWidth: 360, maxHeight: 380,
    backgroundColor: COLORS.white, borderRadius: 20, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 8,
    shadowColor: COLORS.ink, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.15, shadowRadius: 16,
    elevation: 10, overflow: "hidden"
  },
  notificationsHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  notificationsTitle: { ...TYPOGRAPHY.cardTitle },
  notificationsHeaderActions: { flexDirection: "row", alignItems: "center", gap: 12 },
  notificationsMarkRead: { color: COLORS.purple, ...TYPOGRAPHY.small },
  notificationsScroll: { flexGrow: 0, flexShrink: 1, maxHeight: 310 },
  notificationsEmpty: { textAlign: "center", color: COLORS.muted, paddingVertical: 20, ...TYPOGRAPHY.body },
  notificationRow: { flexDirection: "row", alignItems: "flex-start", paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: COLORS.line },
  notificationDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.purple, marginTop: 4, marginEnd: 10 },
  notificationDotRead: { backgroundColor: COLORS.line },
  notificationCopy: { flex: 1, minWidth: 0 },
  notificationItemTitle: { ...TYPOGRAPHY.cardTitle },
  notificationItemMessage: { ...TYPOGRAPHY.body, marginTop: 3 },
  notificationItemMeta: { ...TYPOGRAPHY.small, color: COLORS.blue, marginTop: 5 },
  logoBox: { width: 38, height: 38, borderRadius: 12, backgroundColor: COLORS.ink, justifyContent: "center", alignItems: "center" },
  appTitle: { ...TYPOGRAPHY.title },
  appSubtitle: { ...TYPOGRAPHY.body, color: COLORS.muted },
  loginBrandSubtitle: { ...TYPOGRAPHY.small, letterSpacing: 1.1, marginTop: 4, textAlign: "center" },
  logoutIconBtn: { width: 48, height: 48, alignItems: "center", justifyContent: "center", backgroundColor: COLORS.redSoft, borderRadius: 14 },
  quoteDocumentButton: { flexDirection: "row", alignItems: "center", justifyContent: "center", alignSelf: "flex-start", gap: 7, borderWidth: 1, borderColor: COLORS.line, borderRadius: 14, paddingHorizontal: 14, height: 48, marginTop: 9 },
  quoteDocumentButtonText: { color: COLORS.purple, ...TYPOGRAPHY.button },
  officialDocument: { borderRadius: 18, margin: 20, padding: 16 },
  documentHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderBottomWidth: 1, borderBottomColor: COLORS.line, paddingBottom: 14 },
  documentBrand: { ...TYPOGRAPHY.small, color: COLORS.navy, letterSpacing: 0.7 },
  documentSubtitle: { ...TYPOGRAPHY.small, marginTop: 2 },
  documentTitle: { ...TYPOGRAPHY.title, marginTop: 18 },
  documentMeta: { ...TYPOGRAPHY.body, marginTop: 5 },
  documentLines: { borderTopWidth: 1, borderTopColor: COLORS.line, marginTop: 12, paddingTop: 10 },
  documentLine: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COLORS.timelineBg },
  documentLineName: { flex: 1, ...TYPOGRAPHY.body, color: COLORS.ink },
  documentLinePrice: { ...TYPOGRAPHY.body, color: COLORS.ink, marginStart: 12 },
  documentTotalLine: { borderBottomWidth: 0, marginTop: 5 },
  documentTotalText: { ...TYPOGRAPHY.cardTitle, color: COLORS.navy },
  modalTitle: { ...TYPOGRAPHY.title, marginBottom: 12, flexShrink: 1 },
  pageTitle: { ...TYPOGRAPHY.section, marginBottom: 12 },
  sectionTitle: { ...TYPOGRAPHY.section },
  card: { backgroundColor: COLORS.white, borderRadius: 18, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: COLORS.line, shadowColor: COLORS.ink, shadowOpacity: 0.05, shadowRadius: 10, elevation: 2 },
  partnerRequestCard: { marginBottom: 14 },
  label: { ...TYPOGRAPHY.small, marginBottom: 6 },
  input: { backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.line, borderRadius: 12, height: 48, paddingHorizontal: 14, fontSize: 14, color: COLORS.ink, marginBottom: 12 },
  primaryBtn: { backgroundColor: COLORS.blue, borderRadius: 14, height: 48, paddingHorizontal: 14, alignItems: "center", justifyContent: "center" },
  primaryBtnText: { color: COLORS.white, ...TYPOGRAPHY.button },
  quickRoleBtn: { backgroundColor: COLORS.blueSoft, height: 48, paddingHorizontal: 12, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  quickRoleText: { color: COLORS.blue, ...TYPOGRAPHY.button },
  linkButtonText: { color: COLORS.purple, ...TYPOGRAPHY.button },
  searchBox: { flexDirection: "row", alignItems: "center", backgroundColor: COLORS.white, borderRadius: 12, height: 48, paddingHorizontal: 14, marginBottom: 12, borderWidth: 1, borderColor: COLORS.line },
  searchRow: { flexDirection: "row", gap: 8, marginBottom: 12 },
  scanBtn: { backgroundColor: COLORS.ink, width: 48, height: 48, borderRadius: 14, justifyContent: "center", alignItems: "center" },
  chip: { backgroundColor: COLORS.blueSoft, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  chipText: { color: COLORS.blue, ...TYPOGRAPHY.small },
  filterChip: { height: 48, paddingHorizontal: 14, borderRadius: 14, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.line, marginEnd: 8, alignItems: "center", justifyContent: "center" },
  filterText: { color: COLORS.muted, ...TYPOGRAPHY.button },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  badgeText: { ...TYPOGRAPHY.small },
  metaText: { ...TYPOGRAPHY.body, marginTop: 4 },
  smallLabel: { ...TYPOGRAPHY.small },
  cardTitle: { ...TYPOGRAPHY.cardTitle },
  emptyText: { textAlign: "center", color: COLORS.muted, marginTop: 30, ...TYPOGRAPHY.body },
  backBtn: { width: 48, height: 48, borderRadius: 14, backgroundColor: COLORS.white, justifyContent: "center", alignItems: "center", marginEnd: 10, borderWidth: 1, borderColor: COLORS.line },
  alertBanner: { flexDirection: "row", alignItems: "center", backgroundColor: COLORS.redSoft, borderColor: COLORS.red, borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 12 },
  partSelectRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 10, borderRadius: 10, borderWidth: 1, borderColor: COLORS.line, marginBottom: 6 },
  partPriceText: { ...TYPOGRAPHY.small, marginTop: 3 },
  forceWarrantyRow: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: COLORS.orangeSoft, borderRadius: 10, padding: 10, marginBottom: 12 },
  forceWarrantyText: { flex: 1, ...TYPOGRAPHY.body, color: COLORS.ink },
  terminalSuggestions: { backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.line, borderRadius: 12, marginTop: -7, marginBottom: 10, overflow: "hidden" },
  terminalSuggestion: { minHeight: 48, justifyContent: "center", paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COLORS.line },
  terminalSuggestionSerial: { ...TYPOGRAPHY.cardTitle },
  terminalSuggestionModel: { ...TYPOGRAPHY.small, marginTop: 2 },
  requestTerminalSummary: { padding: 10, backgroundColor: COLORS.white, borderRadius: 10, marginBottom: 12 },
  requestWarrantyBadge: { ...TYPOGRAPHY.small, marginTop: 6 },
  newTerminalFields: { backgroundColor: COLORS.neutralBg, borderRadius: 12, padding: 16, marginBottom: 14 },
  requestTerminalCard: { backgroundColor: COLORS.white, borderRadius: 18, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: COLORS.line },
  fabBtn: { position: "absolute", bottom: 80, right: 20, width: 48, height: 48, borderRadius: 14, backgroundColor: COLORS.blue, justifyContent: "center", alignItems: "center", elevation: 5 },
  modalOverlay: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.45)" },
  modalContent: { backgroundColor: COLORS.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 },
  bottomNav: { position: "absolute", bottom: 0, left: 0, right: 0, flexDirection: "row", justifyContent: "space-around", backgroundColor: COLORS.white, borderTopWidth: 1, borderTopColor: COLORS.line, paddingVertical: 12 },
  navItem: { alignItems: "center" },
  navLabel: { ...TYPOGRAPHY.small, marginTop: 2, color: COLORS.muted },
  languageDropdownAnchor: { alignSelf: "flex-end", zIndex: 5, marginBottom: 14 },
  languageDropdownButton: { flexDirection: "row", alignItems: "center", gap: 7, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.line, borderRadius: 14, height: 48, paddingHorizontal: 12, shadowColor: COLORS.navy, shadowOpacity: 0.06, shadowRadius: 6, elevation: 2 },
  languageDropdownButtonText: { color: COLORS.ink, ...TYPOGRAPHY.button },
  languageDropdownMenu: { position: "absolute", top: 52, right: 0, width: 190, backgroundColor: COLORS.white, borderRadius: 14, padding: 5, borderWidth: 1, borderColor: COLORS.line, shadowColor: COLORS.navy, shadowOpacity: 0.14, shadowRadius: 10, elevation: 6 },
  languageDropdownOption: { minHeight: 48, justifyContent: "center", paddingHorizontal: 9, borderRadius: 12 },
  languageDropdownOptionActive: { backgroundColor: COLORS.timelineBg },
  languageDropdownOptionText: { color: COLORS.muted, ...TYPOGRAPHY.button },
  languageDropdownOptionTextActive: { color: COLORS.ink, fontWeight: "700" },
  kpiRow: { flexDirection: "row", gap: 8, marginBottom: 14 },
  kpiCard: { flex: 1, backgroundColor: COLORS.white, borderRadius: 18, padding: 16, minHeight: 76, justifyContent: "center", borderWidth: 1, borderColor: COLORS.line },
  kpiValue: { fontSize: 23, fontWeight: "900", color: COLORS.ink },
  kpiLabel: { ...TYPOGRAPHY.small, marginTop: 3 },
  importButton: { flexDirection: "row", gap: 8, height: 48, paddingHorizontal: 14, alignItems: "center", justifyContent: "center", backgroundColor: COLORS.blueSoft, borderRadius: 14 },
  importButtonText: { color: COLORS.blue, ...TYPOGRAPHY.button },
  repairCardHeader: { flexDirection: "row", alignItems: "center" },
  terminalIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: COLORS.navy, alignItems: "center", justifyContent: "center" },
  repairWarrantyText: { ...TYPOGRAPHY.small, marginTop: 3 },
  repeatPill: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 5, backgroundColor: COLORS.redSoft, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 12, marginTop: 10 },
  repeatPillText: { color: COLORS.red, ...TYPOGRAPHY.small },
  expandedRepair: { borderTopWidth: 1, borderTopColor: COLORS.line, marginTop: 12, paddingTop: 10 },
  miniTimeline: { marginVertical: 12 },
  miniTimelineItem: { flexDirection: "row", alignItems: "flex-start" },
  timelineRow: { flexDirection: "row", alignItems: "flex-start" },
  timelineTrack: { width: 36, marginEnd: 16, alignItems: "center" },
  timelineDot: { width: 36, height: 36, borderRadius: 18, backgroundColor: COLORS.timelineBg, alignItems: "center", justifyContent: "center", zIndex: 1 },
  timelineDone: { backgroundColor: COLORS.green, borderColor: COLORS.green },
  timelineCurrent: { backgroundColor: COLORS.purple, borderColor: COLORS.purple },
  timelineLine: { position: "absolute", top: 35, bottom: 0, width: 2, backgroundColor: COLORS.line },
  timelineLineDone: { backgroundColor: COLORS.green },
  timelineTextBlock: { flex: 1, paddingTop: 8, paddingBottom: 22 },
  timelineLabel: { ...TYPOGRAPHY.cardTitle, lineHeight: 20 },
  timelineTimestamp: { ...TYPOGRAPHY.small, color: COLORS.faint, marginTop: 3 },
  quoteTotal: { ...TYPOGRAPHY.cardTitle, marginTop: 8, marginBottom: 8 },
  waitingText: { backgroundColor: COLORS.timelineBg, color: COLORS.muted, textAlign: "center", borderRadius: 14, padding: 12, marginTop: 10, ...TYPOGRAPHY.body },
  batchRow: { flexDirection: "row", alignItems: "center", paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: COLORS.line },
  batchRate: { ...TYPOGRAPHY.cardTitle, color: COLORS.blue },
  scannerPreview: { height: 220, overflow: "hidden", backgroundColor: COLORS.ink, borderRadius: 12, marginBottom: 12 },
  scannerCamera: { width: "100%", height: "100%" },
  cardActionBar: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6 },
  cardScanBtn: { width: 48, height: 48, borderRadius: 14, backgroundColor: COLORS.timelineBg, alignItems: "center", justifyContent: "center" },
  cardPrimaryBtn: { flex: 1, backgroundColor: COLORS.purple, height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center", paddingHorizontal: 10 },
  cardPrimaryText: { color: COLORS.white, ...TYPOGRAPHY.button },
  cardPrimaryDisabled: { opacity: 0.45 },
  cardWaiting: { flex: 1, height: 48, borderRadius: 14, backgroundColor: COLORS.line, alignItems: "center", justifyContent: "center", paddingHorizontal: 8 },
  cardWaitingText: { color: COLORS.muted, ...TYPOGRAPHY.button },
  cardQuoteActions: { flex: 1, flexDirection: "row", gap: 5 },
  quoteSecondaryBtn: { flex: 1, height: 48, borderRadius: 14, borderWidth: 1, borderColor: COLORS.line, alignItems: "center", justifyContent: "center", paddingHorizontal: 5 },
  quoteSecondaryText: { color: COLORS.ink, ...TYPOGRAPHY.button },
  quoteRejectBtn: { height: 48, borderRadius: 14, backgroundColor: COLORS.redSoft, alignItems: "center", justifyContent: "center", paddingHorizontal: 8 },
  quoteRejectText: { color: COLORS.red, ...TYPOGRAPHY.button },
  timelineOwner: { ...TYPOGRAPHY.body, marginTop: 2 },
  quoteSummary: { padding: 16, borderRadius: 18, backgroundColor: COLORS.neutralBg, marginTop: 9 },
  photoPreview: { width: "100%", height: 150, borderRadius: 12, marginTop: 8, backgroundColor: COLORS.line },
  importReport: { backgroundColor: COLORS.neutralBg, padding: 16, borderRadius: 18, marginBottom: 14 },
  toastPill: { position: "absolute", bottom: 68, left: 18, right: 18, minHeight: 46, backgroundColor: COLORS.navy, borderRadius: 24, paddingHorizontal: 16, alignItems: "center", justifyContent: "center", zIndex: 30, elevation: 8, shadowColor: COLORS.navy, shadowOpacity: 0.25, shadowRadius: 10 },
  toastText: { color: COLORS.white, ...TYPOGRAPHY.button }
});
