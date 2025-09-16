"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Download, Printer, FileSpreadsheet, FileText, FileType } from "lucide-react";
import { useReactToPrint } from "react-to-print";
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";

// Basic print styles
const printStyles = `
  @page {
    size: A4;
    margin: 0;
  }
  @media print {
    body {
      margin: 0;
      padding: 0;
      color: black !important;
    }
    .print-container {
      width: 210mm;
      height: 297mm;
      page-break-after: always;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
      color-adjust: exact !important;
      color: black !important;
    }
    .bill-half-a4 {
      width: 210mm !important;
      height: 148mm !important;
    }
    .bill-two-up {
      width: 210mm !important;
      height: 148mm !important;
    }
    * {
      color: black !important;
      print-color-adjust: exact !important;
    }
    table, th, td, p, h1, h2, h3, h4, h5, h6, span, div {
      color: black !important;
    }
  }
`;

// Interfaces
interface BillItem {
  name: string;
  product_name?: string;
  quantity: number;
  unit_price: number;
  sale_price: number;
  sale_price_text?: string;
  mrp?: number;
  discount?: number;
  total: number;
}

interface Bill {
  id: string;
  bill_number: string;
  order_id: string;
  order_type: 'visit_order' | 'direct_order';
  store_name: string;
  customer_name: string;
  customer_phone: string;
  store_address: string;
  store_gst: string;
  store_city: string;
  store_state: string;
  bill_date: string;
  due_date: string;
  subtotal: number;
  discount: number;
  cgst_amount: number;
  sgst_amount: number;
  total_gst: number;
  total_amount: number;
  payment_status: 'pending' | 'paid' | 'overdue';
  payment_method: string;
  notes: string;
  bill_items: any;
  company_details: any;
  created_at: string;
  admin_id: string;
}

// Compact Bill Component for 2-up layout
const CompactBill = ({ bill, billItems, formatDate }: { bill: Bill; billItems: BillItem[]; formatDate: (date: string) => string }) => (
  <div className="bg-white border text-black" style={{ width: "210mm", minHeight: "148mm" }}>
    {/* Header with Logo and Company Info */}
    <div className="flex justify-between items-center p-1 bg-gray-50 border-b">
      <div className="flex-1">
        <h1 className="text-xs font-bold text-black">
          {bill.company_details?.name}
        </h1>
        <p className="text-xs text-black mt-0.5">
          {bill.company_details?.address}
        </p>
        <div className="grid grid-cols-2 gap-x-1 mt-0.5 text-xs">
          <p className="text-black">Tel: {bill.company_details?.phone}</p>
          <p className="text-black">{bill.company_details?.email}</p>
          <p className="text-black">GSTIN: {bill.company_details?.gst}</p>
          <p className="text-black">State Code: {bill.company_details?.state_code}</p>
        </div>
      </div>
      <div className="w-8 h-8 relative flex items-center justify-center">
        {bill.company_details?.logo ? (
          <img 
            src={bill.company_details.logo} 
            alt="Company Logo" 
            className="max-w-full max-h-full object-contain"
          />
        ) : (
          <div className="w-full h-full bg-gray-100 flex items-center justify-center text-xs text-black rounded-md">LOGO</div>
        )}
      </div>
    </div>

    {/* Invoice Title and Number */}
    <div className="text-center py-1 bg-gray-100">
      <h2 className="text-xs font-bold text-black">TAX INVOICE</h2>
      <div className="flex justify-center mt-0.5 space-x-2 text-xs">
        <p className="text-black">
          <span className="font-semibold text-black">Bill No:</span> {bill.bill_number}
        </p>
        <p className="text-black">
          <span className="font-semibold text-black">Date:</span> {formatDate(bill.bill_date)}
        </p>
      </div>
    </div>

    {/* Customer Details */}
    <div className="p-1 border-b">
      <h3 className="font-bold text-black mb-0.5 text-xs">CUSTOMER DETAILS</h3>
      <div className="grid grid-cols-1 gap-1 text-xs text-black">
        <div>
          <p className="mb-0.5 text-black"><span className="font-semibold text-black">Name:</span> {bill.customer_name || 'Walk-in Customer'}</p>
          <p className="mb-0.5 text-black"><span className="font-semibold text-black">Phone:</span> {bill.customer_phone || 'N/A'}</p>
          {bill.store_address && (
            <p className="mb-0.5 text-black"><span className="font-semibold text-black">Address:</span> {bill.store_address}</p>
          )}
          {(bill.store_city || bill.store_state) && (
            <p className="mb-0.5 text-black"><span className="font-semibold text-black">Location:</span> {bill.store_city || 'Unknown'}, {bill.store_state || 'Unknown'}</p>
          )}
        </div>
        <div>
          <p className="mb-0.5 text-black"><span className="font-semibold text-black">Store:</span> {bill.store_name || 'Unknown Store'}</p>
          <p className="mb-0.5 text-black"><span className="font-semibold text-black">Payment Method:</span> {bill.payment_method || 'Cash'} 
            {bill.payment_method === 'credit' && 
              <span className="ml-1 text-black">(Bill to Bill)</span>
            }
          </p>
          {bill.store_gst && (
            <p className="text-black"><span className="font-semibold text-black">GSTIN:</span> {bill.store_gst}</p>
          )}
        </div>
      </div>
    </div>

    {/* Order Items */}
    <div className="p-1">
      <h3 className="font-bold text-black mb-1 text-xs">ITEMS</h3>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-gray-50">
            <tr>
              <th className="py-0.5 px-0.5 text-left font-semibold text-black border-b">Description</th>
              <th className="py-0.5 px-0.5 text-center font-semibold text-black border-b">HSN</th>
              <th className="py-0.5 px-0.5 text-center font-semibold text-black border-b">Qty</th>
              <th className="py-0.5 px-0.5 text-right font-semibold text-black border-b">Rate</th>
              <th className="py-0.5 px-0.5 text-right font-semibold text-black border-b">Amount</th>
            </tr>
          </thead>
          <tbody>
            {billItems && billItems.length > 0 ? (
              billItems.map((item, index) => {
                const mrp = Number(item.mrp || 0);
                const salePrice = Number(item.sale_price || item.sale_price_text || 0);
                const discount = Number(item.discount || 0);
                const quantity = Number(item.quantity || 0);
                
                // Business Logic: Discount is applied on Sale Price, not MRP
                const basePrice = salePrice || mrp;
                const discountAmount = (basePrice * discount) / 100;
                const finalPrice = basePrice - discountAmount;
                const total = finalPrice * quantity;
                
                return (
                  <tr key={index} className="border-b hover:bg-gray-50 text-black">
                    <td className="py-0.5 px-0.5 text-black">
                      <div className="font-medium text-black text-xs">{item.name || item.product_name || 'Product'}</div>
                    </td>
                    <td className="py-0.5 px-0.5 text-center text-black text-xs">{"4099"}</td>
                    <td className="py-0.5 px-0.5 text-center text-black text-xs">{quantity} PCS</td>
                    <td className="py-0.5 px-0.5 text-right text-black text-xs">₹{basePrice.toFixed(2)}</td>
                    <td className="py-0.5 px-0.5 text-right font-medium text-black text-xs">₹{total.toFixed(2)}</td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={5} className="py-1 text-center text-black text-xs">
                  No items found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Totals */}
      <div className="mt-1">
        <table className="w-full text-xs text-black">
          <tbody className="text-black">
            <tr className="border-t text-black">
              <td className="py-0.5 text-right font-medium text-black" colSpan={4}>CGST:</td>
              <td className="py-0.5 text-right text-black">₹{(bill.cgst_amount || 0).toFixed(2)}</td>
            </tr>
            <tr className="text-black">
              <td className="py-0.5 text-right font-medium text-black" colSpan={4}>SGST:</td>
              <td className="py-0.5 text-right text-black">₹{(bill.sgst_amount || 0).toFixed(2)}</td>
            </tr>
            
            {bill.discount > 0 && (
              <tr className="text-black">
                <td className="py-0.5 text-right font-medium text-black" colSpan={4}>Discount:</td>
                <td className="py-0.5 text-right text-black">-₹{bill.discount.toFixed(2)}</td>
              </tr>
            )}
            
            <tr className="border-t font-bold text-black">
              <td className="py-1 text-right text-black" colSpan={4}>TOTAL:</td>
              <td className="py-1 text-right text-black">₹{(bill.total_amount || 0).toFixed(2)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    {/* Terms and Signature */}
    <div className="grid grid-cols-1 gap-1 border-t p-1 mt-1">
      <div>
        <h4 className="font-semibold text-xs mb-0.5 text-black">Terms & Conditions</h4>
        <p className="text-xs text-black">
          Goods once sold will not be taken back.
        </p>
      </div>
      <div className="text-right">
        <h4 className="font-semibold text-xs mb-0.5 text-black">For {bill.company_details?.name}</h4>
        <div className="text-xs text-black">
          <p className="mb-0.5 text-black"><strong className="text-black">Bank:</strong> {bill.company_details?.bank_name}</p>
          <p className="mb-0.5 text-black"><strong className="text-black">A/C:</strong> {bill.company_details?.bank_account}</p>
          <p className="mb-0.5 text-black"><strong className="text-black">IFSC:</strong> {bill.company_details?.bank_ifsc}</p>
        </div>
      </div>
    </div>

    {/* Footer */}
    <div className="text-center py-1 bg-gray-50 border-t text-xs text-black mt-auto">
      <p className="text-black">Thank you for your business! | {bill.company_details?.website}</p>
    </div>
  </div>
);

export default function BillPrintPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const billRef = useRef<HTMLDivElement>(null);
  const [bill, setBill] = useState<Bill | null>(null);
  const [billItems, setBillItems] = useState<BillItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [printSize, setPrintSize] = useState<'a4' | 'half-a4' | 'two-up'>('a4');
  
  // Create Supabase client
  const supabaseClient = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  // Fetch bill data
  useEffect(() => {
    async function fetchBillData() {
      setIsLoading(true);
      try {
        console.log("Fetching bill data for ID:", id);
        
        // Get the current user's session
        const { data: { session } } = await supabaseClient.auth.getSession();
        
        if (!session || !session.user) {
          console.error("No authenticated session found");
          throw new Error("You must be logged in to view bill details");
        }
        
        const userId = session.user.id;
        
        // Fetch bill data
        const { data, error } = await supabaseClient
          .from('bills')
          .select('*')
          .eq('id', id)
          .eq('admin_id', userId)
          .single();
        
        if (error) {
          console.error("Error fetching bill:", error);
          throw new Error(`Error fetching bill: ${error.message}`);
        }
        
        if (!data) {
          throw new Error("Bill not found");
        }
        
        console.log("Bill data:", data);
        
        // Parse bill items if needed
        let items = [];
        if (data.bill_items) {
          if (typeof data.bill_items === 'string') {
            try {
              const parsedItems = JSON.parse(data.bill_items);
              items = parsedItems.items || parsedItems || [];
            } catch (error) {
              console.error("Error parsing bill_items:", error);
            }
          } else if (data.bill_items.items && Array.isArray(data.bill_items.items)) {
            items = data.bill_items.items;
          } else if (Array.isArray(data.bill_items)) {
            items = data.bill_items;
          }
        }
        
        // Fetch company settings for logo and details
        const { data: companySettings } = await supabaseClient
          .from('company_settings')
          .select('*')
          .eq('admin_id', userId)
          .single();
        
        console.log("Company settings:", companySettings);
        
        // Merge company settings with bill data
        const billWithCompanyDetails = {
          ...data,
          company_details: companySettings
        };
        
        setBill(billWithCompanyDetails);
        setBillItems(items);
      } catch (error) {
        console.error("Error fetching bill data:", error);
      } finally {
        setIsLoading(false);
      }
    }
    
    if (id) {
      fetchBillData();
    }
  }, [id, supabaseClient]);

  // Setup print functionality
  const handlePrint = useReactToPrint({
    documentTitle: `Bill-${bill?.bill_number || id}`,
    contentRef: billRef,
  });

  // Function to download as PDF
  const handleDownloadPDF = async () => {
    if (!billRef.current) return;
    
    try {
      const canvas = await html2canvas(billRef.current, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
      });
      
      const imgData = canvas.toDataURL('image/png');
      
      // Determine PDF format based on print size
      let pdfFormat = 'a4';
      let imgWidth = 210;
      let imgHeight = 297;
      
      switch (printSize) {
        case 'half-a4':
          pdfFormat = 'a4';
          imgWidth = 210;
          imgHeight = 148; // Half height
          break;
        case 'two-up':
          pdfFormat = 'a4';
          imgWidth = 210; // Full width
          imgHeight = 148; // Half height
          break;
        default:
          pdfFormat = 'a4';
          imgWidth = 210;
          imgHeight = 297;
      }
      
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: pdfFormat
      });
      
      pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
      pdf.save(`Bill-${bill?.bill_number || id}.pdf`);
    } catch (error) {
      console.error("Error generating PDF:", error);
    }
  };

  // Function to export as Excel
  const exportToExcel = () => {
    if (!bill || !billItems) return;
    
    const workbook = XLSX.utils.book_new();
    
    // Bill Details Sheet
    const billDetails = [
      { 'Field': 'Bill Number', 'Value': bill.bill_number },
      { 'Field': 'Order Type', 'Value': bill.order_type === 'visit_order' ? 'Visit Order' : 'Direct Order' },
      { 'Field': 'Bill Date', 'Value': formatDate(bill.bill_date) },
      { 'Field': 'Due Date', 'Value': formatDate(bill.due_date) },
      { 'Field': 'Payment Status', 'Value': bill.payment_status },
      { 'Field': 'Payment Method', 'Value': bill.payment_method || 'Not specified' },
      { 'Field': 'Customer Name', 'Value': bill.customer_name },
      { 'Field': 'Customer Phone', 'Value': bill.customer_phone },
      { 'Field': 'Store Name', 'Value': bill.store_name },
      { 'Field': 'Store Address', 'Value': bill.store_address },
      { 'Field': 'Store GST', 'Value': bill.store_gst },
      { 'Field': 'Subtotal', 'Value': bill.subtotal },
      { 'Field': 'Discount', 'Value': bill.discount },
      { 'Field': 'CGST Amount', 'Value': bill.cgst_amount },
      { 'Field': 'SGST Amount', 'Value': bill.sgst_amount },
      { 'Field': 'Total GST', 'Value': bill.total_gst },
      { 'Field': 'Total Amount', 'Value': bill.total_amount },
      { 'Field': 'Notes', 'Value': bill.notes || 'N/A' }
    ];
    const billDetailsSheet = XLSX.utils.json_to_sheet(billDetails);
    XLSX.utils.book_append_sheet(workbook, billDetailsSheet, 'Bill Details');
    
    // Bill Items Sheet
    const itemsData = billItems.map(item => ({
      'Product Name': item.product_name || item.name,
      'Quantity': item.quantity,
      'Unit Price': item.unit_price || 0,
      'Sale Price': item.sale_price,
      'Total': item.total || (item.quantity * item.sale_price)
    }));
    const itemsSheet = XLSX.utils.json_to_sheet(itemsData);
    XLSX.utils.book_append_sheet(workbook, itemsSheet, 'Bill Items');
    
    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const dataBlob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    saveAs(dataBlob, `Bill-${bill.bill_number}.xlsx`);
  };

  // Function to export as Word
  const exportToWord = () => {
    if (!bill || !billItems) return;
    
    let content = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head>
        <meta charset='utf-8'>
        <title>Bill ${bill.bill_number}</title>
      </head>
      <body>
        <h1>Bill Details</h1>
        <p><strong>Bill Number:</strong> ${bill.bill_number}</p>
        <p><strong>Order Type:</strong> ${bill.order_type === 'visit_order' ? 'Visit Order' : 'Direct Order'}</p>
        <p><strong>Bill Date:</strong> ${formatDate(bill.bill_date)}</p>
        <p><strong>Due Date:</strong> ${formatDate(bill.due_date)}</p>
        <p><strong>Payment Status:</strong> ${bill.payment_status}</p>
        <p><strong>Payment Method:</strong> ${bill.payment_method || 'Not specified'}</p>
        
        <h2>Customer Information</h2>
        <p><strong>Customer Name:</strong> ${bill.customer_name}</p>
        <p><strong>Customer Phone:</strong> ${bill.customer_phone}</p>
        
        <h2>Store Information</h2>
        <p><strong>Store Name:</strong> ${bill.store_name}</p>
        <p><strong>Store Address:</strong> ${bill.store_address}</p>
        <p><strong>Store GST:</strong> ${bill.store_gst}</p>
        
        <h2>Bill Items</h2>
        <table border="1" style="border-collapse: collapse; width: 100%;">
          <tr>
            <th>Product Name</th>
            <th>Quantity</th>
            <th>Unit Price</th>
            <th>Sale Price</th>
            <th>Total</th>
          </tr>
    `;
    
    billItems.forEach(item => {
      content += `
        <tr>
          <td>${item.product_name || item.name}</td>
          <td>${item.quantity}</td>
          <td>${item.unit_price || 0}</td>
          <td>${item.sale_price}</td>
          <td>${item.total || (item.quantity * item.sale_price)}</td>
        </tr>
      `;
    });
    
    content += `
        </table>
        
        <h2>Summary</h2>
        <p><strong>Subtotal:</strong> ${bill.subtotal}</p>
        <p><strong>Discount:</strong> ${bill.discount}</p>
        <p><strong>CGST Amount:</strong> ${bill.cgst_amount}</p>
        <p><strong>SGST Amount:</strong> ${bill.sgst_amount}</p>
        <p><strong>Total GST:</strong> ${bill.total_gst}</p>
        <p><strong>Total Amount:</strong> ${bill.total_amount}</p>
        
        ${bill.notes ? `<h2>Notes</h2><p>${bill.notes}</p>` : ''}
      </body>
      </html>
    `;
    
    const blob = new Blob([content], { type: 'application/msword' });
    saveAs(blob, `Bill-${bill.bill_number}.doc`);
  };

  // Function to get bill container style based on print size
  const getBillContainerStyle = () => {
    const baseStyle = {
      width: "210mm",
      minHeight: "297mm",
      maxWidth: "100%",
      fontFamily: "system-ui, -apple-system, sans-serif",
      color: "black",
    };

    switch (printSize) {
      case 'half-a4':
        return {
          ...baseStyle,
          width: "210mm",
          minHeight: "148mm", // Half height of A4
        };
      case 'two-up':
        return {
          ...baseStyle,
          width: "210mm", // Full width of A4
          minHeight: "148mm", // Half height of A4
        };
      default: // a4
        return baseStyle;
    }
  };

  const formatDate = (dateString?: string): string => {
    if (!dateString) return "N/A";
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
    } catch (error) {
      return 'Invalid date';
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!bill) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh]">
        <h2 className="text-2xl font-bold mb-2">Bill Not Found</h2>
        <p className="text-muted-foreground mb-4">The bill you're looking for doesn't exist or you don't have permission to view it.</p>
        <Button onClick={() => router.push('/dashboard/bills')}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to Bills
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <style jsx global>{printStyles}</style>
      
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Button variant="outline" size="icon" onClick={() => router.push('/dashboard/bills')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-3xl font-bold">Bill</h1>
        </div>
        <div className="flex gap-2 items-center">
          <Select value={printSize} onValueChange={(value) => setPrintSize(value as 'a4' | 'half-a4' | 'two-up')}>
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="Select size" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="a4">A4 Size</SelectItem>
              <SelectItem value="half-a4">Half A4 Size</SelectItem>
              <SelectItem value="two-up">2 Bills on A4</SelectItem>
            </SelectContent>
          </Select>
          <div className="flex gap-2">
            <Button 
              variant="outline"
              onClick={handlePrint}
            >
              <Printer className="mr-2 h-4 w-4" /> Print Bill
            </Button>
            <Button 
              variant="outline"
              onClick={handleDownloadPDF}
            >
              <Download className="mr-2 h-4 w-4" /> PDF
            </Button>
            <Button 
              variant="outline"
              onClick={exportToExcel}
            >
              <FileSpreadsheet className="mr-2 h-4 w-4" /> Excel
            </Button>
            <Button 
              variant="outline"
              onClick={exportToWord}
            >
              <FileType className="mr-2 h-4 w-4" /> Word
            </Button>
          </div>
        </div>
      </div>

      {/* Bill Preview */}
      <div className="mx-auto max-w-3xl p-4 shadow-lg">
        <p className="text-sm text-muted-foreground mb-4">Preview:</p>
        
        {/* Bill Content */}
        {printSize === 'two-up' ? (
          // Two bills stacked vertically (top and bottom)
          <div 
            ref={billRef}
            className="bg-white mx-auto border shadow text-black"
            style={{
              width: "210mm",
              minHeight: "297mm",
              maxWidth: "100%",
              fontFamily: "system-ui, -apple-system, sans-serif",
              color: "black",
              display: "flex",
              flexDirection: "column",
              gap: "0",
            }}
          >
            {/* First Bill (Top Half) */}
            <div className="border-b">
              <CompactBill bill={bill} billItems={billItems} formatDate={formatDate} />
            </div>

            {/* Second Bill (Bottom Half) */}
            <div>
              <CompactBill bill={bill} billItems={billItems} formatDate={formatDate} />
            </div>
          </div>
        ) : (
          // Single bill layout
          <div 
            ref={billRef}
            className={`bg-white mx-auto border shadow text-black ${
              printSize === 'half-a4' ? 'bill-half-a4' : ''
            }`}
            style={getBillContainerStyle()}
          >
            {printSize === 'half-a4' ? (
              // Compact bill for half A4
              <CompactBill bill={bill} billItems={billItems} formatDate={formatDate} />
            ) : (
              // Full size bill for A4
              <>
                {/* Header with Logo and Company Info */}
                <div className="flex justify-between items-center p-6 bg-gray-50 border-b">
                  <div className="flex-1">
                    <h1 className="text-2xl font-bold text-black">
                      {bill.company_details?.name}
                    </h1>
                    <p className="text-sm text-black mt-1">
                      {bill.company_details?.address}
                    </p>
                    <div className="grid grid-cols-2 gap-x-4 mt-2 text-sm">
                      <p className="text-black">Tel: {bill.company_details?.phone}</p>
                      <p className="text-black">{bill.company_details?.email}</p>
                      <p className="text-black">GSTIN: {bill.company_details?.gst}</p>
                      <p className="text-black">State Code: {bill.company_details?.state_code}</p>
                    </div>
                  </div>
                  <div className="w-24 h-24 relative flex items-center justify-center">
                    {bill.company_details?.logo ? (
                      <img 
                        src={bill.company_details.logo} 
                        alt="Company Logo" 
                        className="max-w-full max-h-full object-contain"
                      />
                    ) : (
                      <div className="w-full h-full bg-gray-100 flex items-center justify-center text-sm text-black rounded-md">LOGO</div>
                    )}
                  </div>
                </div>

                {/* Invoice Title and Number */}
                <div className="text-center py-4 bg-gray-100">
                  <h2 className="text-xl font-bold text-black">TAX INVOICE</h2>
                  <div className="flex justify-center mt-1 space-x-8 text-sm">
                    <p className="text-black">
                      <span className="font-semibold text-black">Bill No:</span> {bill.bill_number}
                    </p>
                    <p className="text-black">
                      <span className="font-semibold text-black">Date:</span> {formatDate(bill.bill_date)}
                    </p>
                  </div>
                </div>

                {/* Customer Details */}
                <div className="p-6 border-b">
                  <h3 className="font-bold text-black mb-2">CUSTOMER DETAILS</h3>
                  <div className="grid grid-cols-2 gap-4 text-sm text-black">
                    <div>
                      <p className="mb-1 text-black"><span className="font-semibold text-black">Name:</span> {bill.customer_name || 'Walk-in Customer'}</p>
                      <p className="mb-1 text-black"><span className="font-semibold text-black">Phone:</span> {bill.customer_phone || 'N/A'}</p>
                      {bill.store_address && (
                        <p className="mb-1 text-black"><span className="font-semibold text-black">Address:</span> {bill.store_address}</p>
                      )}
                      {(bill.store_city || bill.store_state) && (
                        <p className="mb-1 text-black"><span className="font-semibold text-black">Location:</span> {bill.store_city || 'Unknown'}, {bill.store_state || 'Unknown'}</p>
                      )}
                    </div>
                    <div>
                      <p className="mb-1 text-black"><span className="font-semibold text-black">Store:</span> {bill.store_name || 'Unknown Store'}</p>
                      <p className="mb-1 text-black"><span className="font-semibold text-black">Payment Method:</span> {bill.payment_method || 'Cash'} 
                        {bill.payment_method === 'credit' && 
                          <span className="ml-1 text-black">(Bill to Bill)</span>
                        }
                      </p>
                      {bill.store_gst && (
                        <p className="text-black"><span className="font-semibold text-black">GSTIN:</span> {bill.store_gst}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Order Items */}
                <div className="p-6">
                  <h3 className="font-bold text-black mb-3">ITEMS</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="py-2 px-3 text-left font-semibold text-black border-b">Description of Goods</th>
                          <th className="py-2 px-3 text-center font-semibold text-black border-b">HSN/SAC</th>
                          <th className="py-2 px-3 text-center font-semibold text-black border-b">Qty</th>
                          <th className="py-2 px-3 text-right font-semibold text-black border-b">MRP</th>
                          <th className="py-2 px-3 text-right font-semibold text-black border-b">Sale Price</th>
                          <th className="py-2 px-3 text-center font-semibold text-black border-b">Discount</th>
                          <th className="py-2 px-3 text-right font-semibold text-black border-b">
                            <div className="text-black">Rate</div>
                            <div className="text-xs font-normal text-black">(Incl. of Tax)</div>
                          </th>
                          <th className="py-2 px-3 text-right font-semibold text-black border-b">
                            <div className="text-black">Rate</div>
                            <div className="text-xs font-normal text-black">(Excl. of Tax)</div>
                          </th>
                          <th className="py-2 px-3 text-right font-semibold text-black border-b">Amount (₹)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {billItems && billItems.length > 0 ? (
                          billItems.map((item, index) => {
                            const mrp = Number(item.mrp || 0);
                            const salePrice = Number(item.sale_price || item.sale_price_text || 0);
                            const discount = Number(item.discount || 0);
                            const quantity = Number(item.quantity || 0);
                            
                            // Business Logic: Discount is applied on Sale Price, not MRP
                            const basePrice = salePrice || mrp;
                            const discountAmount = (basePrice * discount) / 100;
                            const finalPrice = basePrice - discountAmount;
                            const total = finalPrice * quantity;
                            
                            return (
                              <tr key={index} className="border-b hover:bg-gray-50 text-black">
                                <td className="py-3 px-3 text-black">
                                  <div className="font-medium text-black">{item.name || item.product_name || 'Product'}</div>
                                </td>
                                <td className="py-3 px-3 text-center text-black">{"4099"}</td>
                                <td className="py-3 px-3 text-center text-black">{quantity} PCS</td>
                                <td className="py-3 px-3 text-right text-black">₹{mrp.toFixed(2)}</td>
                                <td className="py-3 px-3 text-right text-black">₹{basePrice.toFixed(2)}</td>
                                <td className="py-3 px-3 text-center text-black">{discount}%</td>
                                <td className="py-3 px-3 text-right text-black">₹{finalPrice.toFixed(2)}</td>
                                <td className="py-3 px-3 text-right text-black">₹{(finalPrice / 1.18).toFixed(2)}</td>
                                <td className="py-3 px-3 text-right font-medium text-black">₹{total.toFixed(2)}</td>
                              </tr>
                            );
                          })
                        ) : (
                          <tr>
                            <td colSpan={9} className="py-4 text-center text-black">
                              No items found
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Totals */}
                  <div className="mt-6">
                    <table className="w-full text-black">
                      <tbody className="text-black">
                        <tr className="border-t text-black">
                          <td className="py-2 text-right font-medium text-black" colSpan={5}>CGST:</td>
                          <td className="py-2 text-right text-black">₹{(bill.cgst_amount || 0).toFixed(2)}</td>
                        </tr>
                        <tr className="text-black">
                          <td className="py-2 text-right font-medium text-black" colSpan={5}>SGST:</td>
                          <td className="py-2 text-right text-black">₹{(bill.sgst_amount || 0).toFixed(2)}</td>
                        </tr>
                        
                        {bill.discount > 0 && (
                          <tr className="text-black">
                            <td className="py-2 text-right font-medium text-black" colSpan={5}>Discount:</td>
                            <td className="py-2 text-right text-black">-₹{bill.discount.toFixed(2)}</td>
                          </tr>
                        )}
                        
                        <tr className="border-t font-bold text-black">
                          <td className="py-3 text-right text-black" colSpan={5}>TOTAL:</td>
                          <td className="py-3 text-right text-black">₹{(bill.total_amount || 0).toFixed(2)}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Terms and Signature */}
                <div className="grid grid-cols-2 gap-4 border-t p-6 mt-6">
                  <div>
                    <h4 className="font-semibold text-sm mb-2 text-black">Terms & Conditions</h4>
                    <p className="text-xs text-black">
                      Goods once sold will not be taken back.
                    </p>
                  </div>
                  <div className="text-right">
                    <h4 className="font-semibold text-sm mb-2 text-black">For {bill.company_details?.name}</h4>
                    <div className="text-xs text-black">
                      <p className="mb-1 text-black"><strong className="text-black">Bank:</strong> {bill.company_details?.bank_name}</p>
                      <p className="mb-1 text-black"><strong className="text-black">A/C:</strong> {bill.company_details?.bank_account}</p>
                      <p className="mb-1 text-black"><strong className="text-black">IFSC:</strong> {bill.company_details?.bank_ifsc}</p>
                    </div>
                  </div>
                </div>

                {/* Footer */}
                <div className="text-center py-4 bg-gray-50 border-t text-sm text-black mt-auto">
                  <p className="text-black">Thank you for your business! | {bill.company_details?.website}</p>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
} 