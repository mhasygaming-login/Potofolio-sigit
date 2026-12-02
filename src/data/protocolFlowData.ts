export type ProtocolId = 'dhcp' | 'dns' | 'tcp' | 'nat';

export type PacketTone = 'query' | 'response' | 'ack' | 'nat';

export interface ProtocolNodeSpec {
  id: string;
  label: string;
  sublabel: string;
  icon: 'client' | 'router' | 'server' | 'resolver' | 'dns-tree' | 'globe';
  /** Desktop SVG coordinate (viewBox 760x320) */
  desktop: { x: number; y: number };
  /** Mobile vertical SVG coordinate (viewBox 340x400) */
  mobile: { x: number; y: number };
}

export interface ProtocolLinkSpec {
  id: string;
  from: string;
  to: string;
  label?: string;
}

export interface ProtocolPacketField {
  label: string;
  value: string;
}

export interface ProtocolStepSpec {
  id: string;
  stepNumber: number;
  shortLabel: string;
  title: string;
  fromNodeId: string;
  toNodeId: string;
  linkId: string;
  reverseLink?: boolean;
  packetBadge: string;
  packetTone: PacketTone;
  transmissionMode: string;
  senderLabel: string;
  receiverLabel: string;
  explanation: string;
  packetFields: ProtocolPacketField[];
  /** Optional TCP sequence diagram metadata */
  sequenceRow?: {
    arrowLabel: string;
    flags: string;
    seqAck: string;
    direction: 'right' | 'left';
    note: string;
  };
  /** Optional NAT translation table snapshot for active step */
  natSnapshot?: {
    insideLocal: string;
    insideGlobal: string;
    outsideTarget: string;
    stateNote: string;
  };
}

export interface ProtocolScenario {
  id: ProtocolId;
  tabLabel: string;
  name: string;
  summary: string;
  diagramMode: 'topology' | 'sequence';
  nodes: ProtocolNodeSpec[];
  links: ProtocolLinkSpec[];
  steps: ProtocolStepSpec[];
}

export const PROTOCOL_SCENARIOS: ProtocolScenario[] = [
  {
    id: 'dhcp',
    tabLabel: 'DHCP (DORA)',
    name: 'DHCP — DORA Process',
    summary:
      'Proses otomatis client memperoleh alamat IP, subnet mask, gateway, dan DNS dari DHCP Server melalui empat pesan: Discover, Offer, Request, Acknowledge.',
    diagramMode: 'topology',
    nodes: [
      {
        id: 'dhcp-client',
        label: 'Client',
        sublabel: 'Host Baru (0.0.0.0 → .24)',
        icon: 'client',
        desktop: { x: 145, y: 160 },
        mobile: { x: 170, y: 74 },
      },
      {
        id: 'dhcp-server',
        label: 'DHCP Server',
        sublabel: 'MikroTik (192.168.10.1)',
        icon: 'router',
        desktop: { x: 615, y: 160 },
        mobile: { x: 170, y: 316 },
      },
    ],
    links: [
      {
        id: 'client-dhcp',
        from: 'dhcp-client',
        to: 'dhcp-server',
        label: 'VLAN 10 · UDP 67/68',
      },
    ],
    steps: [
      {
        id: 'dhcp-discover',
        stepNumber: 1,
        shortLabel: 'Discover',
        title: '1. DHCP Discover',
        fromNodeId: 'dhcp-client',
        toNodeId: 'dhcp-server',
        linkId: 'client-dhcp',
        packetBadge: 'DHCPDISCOVER',
        packetTone: 'query',
        transmissionMode: 'Broadcast (L2/L3)',
        senderLabel: 'Client (0.0.0.0:68 · MAC Client)',
        receiverLabel: 'Semua Host / DHCP Server (255.255.255.255:67)',
        explanation:
          'Client yang baru terhubung belum memiliki alamat IP, sehingga mengirim pesan Broadcast DHCP Discover ke seluruh jaringan lokal untuk mencari DHCP Server yang aktif.',
        packetFields: [
          { label: 'Pesan & Transport', value: 'DHCPDISCOVER · UDP Src 68 → Dst 67' },
          { label: 'Mode Pengiriman', value: 'Broadcast (255.255.255.255)' },
          { label: 'Konfigurasi Diminta', value: 'IPv4 Lease, Gateway, DNS Server' },
        ],
      },
      {
        id: 'dhcp-offer',
        stepNumber: 2,
        shortLabel: 'Offer',
        title: '2. DHCP Offer',
        fromNodeId: 'dhcp-server',
        toNodeId: 'dhcp-client',
        linkId: 'client-dhcp',
        reverseLink: true,
        packetBadge: 'DHCPOFFER',
        packetTone: 'response',
        transmissionMode: 'Unicast / Broadcast',
        senderLabel: 'DHCP Server MikroTik (192.168.10.1:67)',
        receiverLabel: 'Client (Penawaran 192.168.10.24)',
        explanation:
          'DHCP Server merespons dengan DHCP Offer yang menawarkan kandidat alamat IPv4 (192.168.10.24/24), Default Gateway (192.168.10.1), dan DNS Server (10.20.30.10).',
        packetFields: [
          { label: 'Pesan & Transport', value: 'DHCPOFFER · UDP Src 67 → Dst 68' },
          { label: 'IP Ditawarkan', value: '192.168.10.24 /24 (Lease 24 Jam)' },
          { label: 'Gateway & DNS', value: 'GW 192.168.10.1 · DNS 10.20.30.10' },
        ],
      },
      {
        id: 'dhcp-request',
        stepNumber: 3,
        shortLabel: 'Request',
        title: '3. DHCP Request',
        fromNodeId: 'dhcp-client',
        toNodeId: 'dhcp-server',
        linkId: 'client-dhcp',
        packetBadge: 'DHCPREQUEST',
        packetTone: 'query',
        transmissionMode: 'Broadcast (Konfirmasi Pilihan)',
        senderLabel: 'Client (0.0.0.0:68)',
        receiverLabel: 'DHCP Server 192.168.10.1 (255.255.255.255:67)',
        explanation:
          'Client menyetujui penawaran IP 192.168.10.24 dengan mengirim DHCP Request secara Broadcast agar server terpilih memproses sewa dan server lain menarik penawarannya.',
        packetFields: [
          { label: 'Pesan & Transport', value: 'DHCPREQUEST · UDP Src 68 → Dst 67' },
          { label: 'Requested IP', value: '192.168.10.24' },
          { label: 'Server Identifier', value: '192.168.10.1 (MikroTik)' },
        ],
      },
      {
        id: 'dhcp-ack',
        stepNumber: 4,
        shortLabel: 'Acknowledge',
        title: '4. DHCP Acknowledge (ACK)',
        fromNodeId: 'dhcp-server',
        toNodeId: 'dhcp-client',
        linkId: 'client-dhcp',
        reverseLink: true,
        packetBadge: 'DHCPACK',
        packetTone: 'ack',
        transmissionMode: 'Unicast / Broadcast',
        senderLabel: 'DHCP Server MikroTik (192.168.10.1:67)',
        receiverLabel: 'Client (192.168.10.24:68)',
        explanation:
          'DHCP Server mengesahkan penyewaan IP melalui DHCP ACK. Client resmi memasang IP 192.168.10.24/24 beserta gateway dan siap berkomunikasi di jaringan.',
        packetFields: [
          { label: 'Pesan & Transport', value: 'DHCPACK · UDP Src 67 → Dst 68' },
          { label: 'Status Lease', value: 'Aktif · IP 192.168.10.24 Terpasang' },
          { label: 'Parameter Final', value: 'Mask 255.255.255.0 · GW 192.168.10.1' },
        ],
      },
    ],
  },
  {
    id: 'dns',
    tabLabel: 'DNS Resolution',
    name: 'DNS Resolution (example.com)',
    summary:
      'Mekanisme menerjemahkan nama domain yang mudah dibaca manusia (example.com) menjadi alamat IP numerik melalui DNS Resolver dan hierarki server DNS.',
    diagramMode: 'topology',
    nodes: [
      {
        id: 'dns-client',
        label: 'Client',
        sublabel: 'Browser (192.168.10.24)',
        icon: 'client',
        desktop: { x: 110, y: 160 },
        mobile: { x: 170, y: 58 },
      },
      {
        id: 'dns-resolver',
        label: 'DNS Resolver',
        sublabel: 'Recursive (10.20.30.10)',
        icon: 'resolver',
        desktop: { x: 380, y: 160 },
        mobile: { x: 170, y: 196 },
      },
      {
        id: 'dns-auth',
        label: 'DNS Hierarchy',
        sublabel: 'Root · TLD · Authoritative',
        icon: 'dns-tree',
        desktop: { x: 650, y: 160 },
        mobile: { x: 170, y: 334 },
      },
    ],
    links: [
      {
        id: 'client-resolver',
        from: 'dns-client',
        to: 'dns-resolver',
        label: 'UDP 53 · Query / Response',
      },
      {
        id: 'resolver-auth',
        from: 'dns-resolver',
        to: 'dns-auth',
        label: 'Iterative Lookup',
      },
    ],
    steps: [
      {
        id: 'dns-step-query-create',
        stepNumber: 1,
        shortLabel: 'DNS Query',
        title: '1. Client Membuat DNS Query',
        fromNodeId: 'dns-client',
        toNodeId: 'dns-resolver',
        linkId: 'client-resolver',
        packetBadge: 'QUERY: example.com',
        packetTone: 'query',
        transmissionMode: 'Recursive Query (UDP Port 53)',
        senderLabel: 'Client Browser (192.168.10.24)',
        receiverLabel: 'DNS Resolver Lokal (10.20.30.10:53)',
        explanation:
          'Pengguna mengetik example.com di browser. Karena cache lokal kosong, Client mengirim DNS Query bertipe A Record menuju DNS Resolver untuk menanyakan alamat IPv4 domain tersebut.',
        packetFields: [
          { label: 'Jenis Pesan', value: 'DNS Query (Standard Query · Flag QR=0)' },
          { label: 'Pertanyaan (QNAME)', value: 'example.com · Tipe: A (IPv4)' },
          { label: 'Protokol & Port', value: 'UDP Port 53' },
        ],
      },
      {
        id: 'dns-step-resolver-lookup',
        stepNumber: 2,
        shortLabel: 'Resolver Lookup',
        title: '2. Resolver Mencari ke Hierarki DNS',
        fromNodeId: 'dns-resolver',
        toNodeId: 'dns-auth',
        linkId: 'resolver-auth',
        packetBadge: 'ITERATIVE QUERY',
        packetTone: 'query',
        transmissionMode: 'Iterative Query (Root → TLD .com → Auth)',
        senderLabel: 'DNS Resolver (10.20.30.10)',
        receiverLabel: 'Root / TLD (.com) / Authoritative Nameserver',
        explanation:
          'Resolver belum memiliki cache untuk example.com, lalu menelusuri hierarki DNS secara bertahap: bertanya ke Root Server, diarahkan ke TLD (.com), hingga ke Authoritative Nameserver.',
        packetFields: [
          { label: 'Jenis Pesan', value: 'Iterative DNS Query (QR=0)' },
          { label: 'Urutan Pencarian', value: 'Root (.) → TLD (.com) → Authoritative NS' },
          { label: 'Target Record', value: 'A Record milik example.com' },
        ],
      },
      {
        id: 'dns-step-auth-answer',
        stepNumber: 3,
        shortLabel: 'Record Found',
        title: '3. Jawaban Record Diterima Resolver',
        fromNodeId: 'dns-auth',
        toNodeId: 'dns-resolver',
        linkId: 'resolver-auth',
        reverseLink: true,
        packetBadge: 'ANSWER: 93.184.216.34',
        packetTone: 'response',
        transmissionMode: 'Authoritative DNS Response (UDP 53)',
        senderLabel: 'Authoritative Nameserver (example.com)',
        receiverLabel: 'DNS Resolver (10.20.30.10)',
        explanation:
          'Authoritative Nameserver mengembalikan DNS Response berisi jawaban A Record simulasi (93.184.216.34) dengan nilai TTL. Resolver menyimpannya sementara di cache.',
        packetFields: [
          { label: 'Jenis Pesan', value: 'DNS Response (Flag QR=1 · Authoritative)' },
          { label: 'Jawaban (Simulasi)', value: 'example.com → A 93.184.216.34' },
          { label: 'Caching', value: 'Disimpan di Resolver sesuai TTL' },
        ],
      },
      {
        id: 'dns-step-client-response',
        stepNumber: 4,
        shortLabel: 'DNS Response',
        title: '4. DNS Response Dikirim ke Client',
        fromNodeId: 'dns-resolver',
        toNodeId: 'dns-client',
        linkId: 'client-resolver',
        reverseLink: true,
        packetBadge: 'RESPONSE: 93.184.216.34',
        packetTone: 'ack',
        transmissionMode: 'DNS Response ke Client (UDP 53)',
        senderLabel: 'DNS Resolver (10.20.30.10:53)',
        receiverLabel: 'Client Browser (192.168.10.24)',
        explanation:
          'Berbeda dengan DNS Query yang hanya membawa pertanyaan (QR=0), DNS Response membawa jawaban IP (QR=1). Client kini mengetahui IP tujuan dan siap membuka koneksi ke server web.',
        packetFields: [
          { label: 'Perbedaan Kunci', value: 'Query: Tanya domain (QR=0) · Response: Hasil IP (QR=1)' },
          { label: 'Hasil Resolusi', value: '93.184.216.34 (contoh edukatif, bukan DNS aktual)' },
          { label: 'Status Client', value: 'IP tujuan diperoleh · Siap TCP Handshake' },
        ],
      },
    ],
  },
  {
    id: 'tcp',
    tabLabel: 'TCP 3-Way Handshake',
    name: 'TCP Three-Way Handshake',
    summary:
      'Mekanisme pembentukan koneksi TCP yang andal antara Client dan Server sebelum pertukaran data dimulai melalui tahapan SYN, SYN-ACK, dan ACK.',
    diagramMode: 'sequence',
    nodes: [
      {
        id: 'tcp-client',
        label: 'Client (Sender)',
        sublabel: '192.168.10.24 : 51420',
        icon: 'client',
        desktop: { x: 185, y: 52 },
        mobile: { x: 82, y: 48 },
      },
      {
        id: 'tcp-server',
        label: 'Server (Receiver)',
        sublabel: '10.20.30.10 : 443',
        icon: 'server',
        desktop: { x: 575, y: 52 },
        mobile: { x: 258, y: 48 },
      },
    ],
    links: [
      { id: 'tcp-seq-1', from: 'tcp-client', to: 'tcp-server' },
      { id: 'tcp-seq-2', from: 'tcp-server', to: 'tcp-client' },
      { id: 'tcp-seq-3', from: 'tcp-client', to: 'tcp-server' },
    ],
    steps: [
      {
        id: 'tcp-syn',
        stepNumber: 1,
        shortLabel: 'SYN',
        title: '1. SYN (Synchronize)',
        fromNodeId: 'tcp-client',
        toNodeId: 'tcp-server',
        linkId: 'tcp-seq-1',
        packetBadge: 'SYN (Seq=100)',
        packetTone: 'query',
        transmissionMode: 'TCP Segment · Unicast',
        senderLabel: 'Client (192.168.10.24:51420 · State: SYN-SENT)',
        receiverLabel: 'Server (10.20.30.10:443 · State: LISTEN)',
        explanation:
          'Client memulai koneksi dengan mengirim segmen berflag SYN (Synchronize) beserta Initial Sequence Number (Seq=100) untuk menyinkronkan nomor urut paket.',
        packetFields: [
          { label: 'TCP Flag Aktif', value: 'SYN = 1 (Minta buka sesi & sinkronisasi)' },
          { label: 'Nomor Urut', value: 'Seq = 100 · Ack = 0' },
          { label: 'Port Tujuan', value: 'TCP 443 (HTTPS Service)' },
        ],
        sequenceRow: {
          arrowLabel: '1. SYN (Seq=100)',
          flags: 'SYN',
          seqAck: 'Seq=100',
          direction: 'right',
          note: 'Permintaan buka koneksi',
        },
      },
      {
        id: 'tcp-syn-ack',
        stepNumber: 2,
        shortLabel: 'SYN-ACK',
        title: '2. SYN-ACK (Synchronize-Acknowledge)',
        fromNodeId: 'tcp-server',
        toNodeId: 'tcp-client',
        linkId: 'tcp-seq-2',
        packetBadge: 'SYN-ACK (Seq=300, Ack=101)',
        packetTone: 'response',
        transmissionMode: 'TCP Segment · Unicast',
        senderLabel: 'Server (10.20.30.10:443 · State: SYN-RECEIVED)',
        receiverLabel: 'Client (192.168.10.24:51420)',
        explanation:
          'Server menerima SYN lalu membalas dengan dua flag sekaligus: ACK (mengonfirmasi Seq Client dengan Ack = 100 + 1 = 101) dan SYN (mengirim Seq milik Server = 300).',
        packetFields: [
          { label: 'TCP Flag Aktif', value: 'SYN = 1, ACK = 1' },
          { label: 'Nomor Urut', value: 'Seq = 300 · Ack = 101' },
          { label: 'Fungsi Flag', value: 'Setujui sesi + sinkronisasi balik Server' },
        ],
        sequenceRow: {
          arrowLabel: '2. SYN-ACK (Seq=300, Ack=101)',
          flags: 'SYN + ACK',
          seqAck: 'Seq=300, Ack=101',
          direction: 'left',
          note: 'Server setuju & kirim Seq balik',
        },
      },
      {
        id: 'tcp-ack',
        stepNumber: 3,
        shortLabel: 'ACK',
        title: '3. ACK (Acknowledge) → Koneksi Terhubung',
        fromNodeId: 'tcp-client',
        toNodeId: 'tcp-server',
        linkId: 'tcp-seq-3',
        packetBadge: 'ACK (Seq=101, Ack=301)',
        packetTone: 'ack',
        transmissionMode: 'TCP Segment · Established',
        senderLabel: 'Client (192.168.10.24:51420 · ESTABLISHED)',
        receiverLabel: 'Server (10.20.30.10:443 · ESTABLISHED)',
        explanation:
          'Client mengirim flag ACK dengan nilai Ack = 300 + 1 = 301 sebagai tanda menerima Seq Server. Kedua sisi kini berstatus ESTABLISHED dan transfer data siap dimulai.',
        packetFields: [
          { label: 'TCP Flag Aktif', value: 'ACK = 1 (Konfirmasi akhir handshake)' },
          { label: 'Nomor Urut', value: 'Seq = 101 · Ack = 301' },
          { label: 'Status Sesi', value: 'ESTABLISHED · Siap Transfer Data' },
        ],
        sequenceRow: {
          arrowLabel: '3. ACK (Seq=101, Ack=301)',
          flags: 'ACK',
          seqAck: 'Seq=101, Ack=301',
          direction: 'right',
          note: 'Koneksi ESTABLISHED · Data Transfer Start',
        },
      },
    ],
  },
  {
    id: 'nat',
    tabLabel: 'NAT Translation',
    name: 'NAT Translation (PAT / Masquerade)',
    summary:
      'Mekanisme Router menerjemahkan alamat IP Private jaringan lokal menjadi alamat IP Public saat mengakses Internet, lalu mengembalikan paket balasan ke host asal.',
    diagramMode: 'topology',
    nodes: [
      {
        id: 'nat-client',
        label: 'Private Host',
        sublabel: '192.168.10.24 : 51420',
        icon: 'client',
        desktop: { x: 110, y: 150 },
        mobile: { x: 170, y: 58 },
      },
      {
        id: 'nat-router',
        label: 'Router NAT',
        sublabel: 'LAN .1 ↔ WAN 203.0.113.10',
        icon: 'router',
        desktop: { x: 380, y: 150 },
        mobile: { x: 170, y: 196 },
      },
      {
        id: 'nat-internet',
        label: 'Public Server',
        sublabel: '198.51.100.20 : 443',
        icon: 'globe',
        desktop: { x: 650, y: 150 },
        mobile: { x: 170, y: 334 },
      },
    ],
    links: [
      {
        id: 'lan-nat',
        from: 'nat-client',
        to: 'nat-router',
        label: 'Private LAN (192.168.10.0/24)',
      },
      {
        id: 'nat-wan',
        from: 'nat-router',
        to: 'nat-internet',
        label: 'Public WAN (Simulated)',
      },
    ],
    steps: [
      {
        id: 'nat-outbound-private',
        stepNumber: 1,
        shortLabel: 'Private Request',
        title: '1. Paket Keluar dengan Private IP',
        fromNodeId: 'nat-client',
        toNodeId: 'nat-router',
        linkId: 'lan-nat',
        packetBadge: 'SRC 192.168.10.24:51420',
        packetTone: 'query',
        transmissionMode: 'Private LAN Packet (Belum Diterjemahkan)',
        senderLabel: 'Private Host (192.168.10.24 · Port 51420)',
        receiverLabel: 'Router MikroTik Gateway (192.168.10.1)',
        explanation:
          'Client di jaringan lokal mengirim permintaan menuju Public Server (198.51.100.20:443). Alamat sumbernya masih berupa Private IP 192.168.10.24 yang tidak dapat dirutekan di Internet publik.',
        packetFields: [
          { label: 'Private Source IP', value: '192.168.10.24 (RFC 1918 Private)' },
          { label: 'Source Port', value: '51420 (Ephemeral Port Client)' },
          { label: 'Destination', value: '198.51.100.20:443 (Public Server)' },
        ],
        natSnapshot: {
          insideLocal: '192.168.10.24:51420',
          insideGlobal: 'Menunggu translasi NAT...',
          outsideTarget: '198.51.100.20:443',
          stateNote: 'Paket tiba di interface LAN Router',
        },
      },
      {
        id: 'nat-translate-outbound',
        stepNumber: 2,
        shortLabel: 'NAT Translate',
        title: '2. Router Mengubah ke Public IP & Port Baru',
        fromNodeId: 'nat-router',
        toNodeId: 'nat-internet',
        linkId: 'nat-wan',
        packetBadge: 'NAT 203.0.113.10:40128',
        packetTone: 'nat',
        transmissionMode: 'Source NAT (PAT / Masquerade)',
        senderLabel: 'Router WAN (Public IP 203.0.113.10 · Port 40128)',
        receiverLabel: 'Public Server (198.51.100.20:443)',
        explanation:
          'Router MikroTik mencatat pemetaan di tabel NAT, mengganti Private Source IP 192.168.10.24:51420 menjadi Public IP 203.0.113.10 dengan Translated Port 40128, lalu meneruskannya ke Public Server.',
        packetFields: [
          { label: 'Public IP (Simulasi)', value: '203.0.113.10 (Interface WAN Router)' },
          { label: 'Translated Port', value: '40128 (Pemetaan PAT dari 51420)' },
          { label: 'Perubahan Header', value: '192.168.10.24:51420 → 203.0.113.10:40128' },
        ],
        natSnapshot: {
          insideLocal: '192.168.10.24:51420',
          insideGlobal: '203.0.113.10:40128',
          outsideTarget: '198.51.100.20:443',
          stateNote: 'Entri NAT aktif disimpan di Router',
        },
      },
      {
        id: 'nat-return-wan',
        stepNumber: 3,
        shortLabel: 'Return Traffic',
        title: '3. Public Server Membalas ke Public IP Router',
        fromNodeId: 'nat-internet',
        toNodeId: 'nat-router',
        linkId: 'nat-wan',
        reverseLink: true,
        packetBadge: 'DST 203.0.113.10:40128',
        packetTone: 'response',
        transmissionMode: 'Return Traffic (Public WAN)',
        senderLabel: 'Public Server (198.51.100.20:443)',
        receiverLabel: 'Router WAN (203.0.113.10:40128)',
        explanation:
          'Public Server hanya mengenal alamat publik Router, sehingga mengirimkan Return Traffic ke 203.0.113.10 port 40128.',
        packetFields: [
          { label: 'Sumber Balasan', value: '198.51.100.20:443' },
          { label: 'Tujuan Publik', value: '203.0.113.10:40128' },
          { label: 'Lookup Router', value: 'Port 40128 cocok dengan 192.168.10.24:51420' },
        ],
        natSnapshot: {
          insideLocal: '192.168.10.24:51420',
          insideGlobal: '203.0.113.10:40128',
          outsideTarget: '198.51.100.20:443',
          stateNote: 'Return traffic dicocokkan dengan tabel NAT',
        },
      },
      {
        id: 'nat-restore-private',
        stepNumber: 4,
        shortLabel: 'Private Delivered',
        title: '4. Reverse NAT ke Private Host Asal',
        fromNodeId: 'nat-router',
        toNodeId: 'nat-client',
        linkId: 'lan-nat',
        reverseLink: true,
        packetBadge: 'RESTORED 192.168.10.24:51420',
        packetTone: 'ack',
        transmissionMode: 'Reverse NAT (LAN Delivery)',
        senderLabel: 'Router LAN Gateway (192.168.10.1)',
        receiverLabel: 'Private Host (192.168.10.24:51420)',
        explanation:
          'Berdasarkan tabel NAT, Router menerjemahkan kembali tujuan 203.0.113.10:40128 ke alamat privat asli 192.168.10.24:51420 dan mengantarkan respons ke Client.',
        packetFields: [
          { label: 'Translasi Balik', value: '203.0.113.10:40128 → 192.168.10.24:51420' },
          { label: 'Private Host Tujuan', value: '192.168.10.24 (Port 51420)' },
          { label: 'Catatan Simulasi', value: 'IP publik 203.0.113.10 bersifat contoh edukatif' },
        ],
        natSnapshot: {
          insideLocal: '192.168.10.24:51420',
          insideGlobal: '203.0.113.10:40128',
          outsideTarget: '198.51.100.20:443',
          stateNote: 'Sesi balasan terkirim ke Private Host',
        },
      },
    ],
  },
];
