export const defaultPrivacySections = [
  {
    id: 'introducao',
    title: 'Introdução',
    icon: 'Shield',
    content: `<div class="space-y-4">
  <p>A sua privacidade é muito importante para nós. Tratamos seus dados pessoais com transparência, segurança e respeito.</p>
  <p>Esta Política de Privacidade descreve como coletamos, usamos, armazenamos e protegemos suas informações quando você utiliza nosso site e serviços.</p>
  <div class="bg-purple-50 p-6 rounded-2xl border border-purple-100">
    <p class="font-semibold text-purple-800">Compromisso Artesão Conectado:</p>
    <p class="text-gray-600 mt-2">Seguimos rigorosamente a Lei Geral de Proteção de Dados (LGPD - Lei nº 13.709/2018) e as melhores práticas de segurança da informação.</p>
  </div>
</div>`
  },
  {
    id: 'coleta',
    title: 'Dados que coletamos',
    icon: 'Database',
    content: `<div class="space-y-6">
  <p>Coletamos apenas os dados necessários para oferecer nossos serviços e melhorar sua experiência.</p>
  <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
    <div class="bg-gray-50 p-5 rounded-2xl border border-gray-100">
      <h4 class="font-bold text-gray-800 mb-3 flex items-center gap-2">Dados que você nos fornece</h4>
      <ul class="space-y-2 text-sm text-gray-600">
        <li>• Nome completo e CPF</li>
        <li>• Endereço de e-mail e telefone</li>
        <li>• Endereço de entrega e cobrança</li>
        <li>• Dados de pagamento (processados de forma segura)</li>
      </ul>
    </div>
    <div class="bg-gray-50 p-5 rounded-2xl border border-gray-100">
      <h4 class="font-bold text-gray-800 mb-3 flex items-center gap-2">Dados coletados automaticamente</h4>
      <ul class="space-y-2 text-sm text-gray-600">
        <li>• Endereço IP e tipo de dispositivo</li>
        <li>• Navegador e sistema operacional</li>
        <li>• Páginas visitadas e produtos visualizados</li>
        <li>• Origem do tráfego (como você chegou até nós)</li>
      </ul>
    </div>
  </div>
</div>`
  },
  {
    id: 'uso',
    title: 'Como usamos seus dados',
    icon: 'FileText',
    content: `<div class="space-y-4">
  <p>Utilizamos suas informações para as seguintes finalidades:</p>
  <ul class="grid grid-cols-1 gap-3">
    <li class="flex items-center gap-3 bg-white p-3 rounded-xl border border-gray-100 shadow-sm"><span class="text-gray-600">Processar e entregar seus pedidos</span></li>
    <li class="flex items-center gap-3 bg-white p-3 rounded-xl border border-gray-100 shadow-sm"><span class="text-gray-600">Enviar atualizações sobre o status da compra</span></li>
    <li class="flex items-center gap-3 bg-white p-3 rounded-xl border border-gray-100 shadow-sm"><span class="text-gray-600">Prestar suporte e atendimento ao cliente</span></li>
    <li class="flex items-center gap-3 bg-white p-3 rounded-xl border border-gray-100 shadow-sm"><span class="text-gray-600">Prevenir fraudes e garantir sua segurança</span></li>
    <li class="flex items-center gap-3 bg-white p-3 rounded-xl border border-gray-100 shadow-sm"><span class="text-gray-600">Personalizar sua experiência e recomendar produtos</span></li>
    <li class="flex items-center gap-3 bg-white p-3 rounded-xl border border-gray-100 shadow-sm"><span class="text-gray-600">Enviar novidades e promoções (apenas com seu consentimento)</span></li>
  </ul>
</div>`
  },
  {
    id: 'cookies',
    title: 'Cookies e tecnologias',
    icon: 'Cookie',
    content: `<div class="space-y-4">
  <p>Utilizamos cookies para melhorar o funcionamento do site e sua experiência de navegação.</p>
  <div class="space-y-4">
    <div class="border-l-4 border-purple-500 pl-4 py-1">
      <h4 class="font-bold text-gray-800">Cookies Essenciais</h4>
      <p class="text-sm text-gray-600">Necessários para o site funcionar (login, carrinho de compras, etc).</p>
    </div>
    <div class="border-l-4 border-blue-500 pl-4 py-1">
      <h4 class="font-bold text-gray-800">Cookies de Análise</h4>
      <p class="text-sm text-gray-600">Nos ajudam a entender como os visitantes usam o site.</p>
    </div>
    <div class="border-l-4 border-amber-500 pl-4 py-1">
      <h4 class="font-bold text-gray-800">Cookies de Marketing</h4>
      <p class="text-sm text-gray-600">Usados para mostrar anúncios relevantes para você.</p>
    </div>
  </div>
  <p class="text-sm text-gray-500 mt-4">Você pode gerenciar suas preferências de cookies nas configurações do seu navegador.</p>
</div>`
  },
  {
    id: 'compartilhamento',
    title: 'Compartilhamento de dados',
    icon: 'Share2',
    content: `<div class="space-y-4">
  <p>Não vendemos seus dados pessoais. Compartilhamos informações apenas quando necessário para:</p>
  <ul class="space-y-3 text-gray-600">
    <li class="flex items-start gap-3">
      <span class="bg-purple-100 p-1 rounded text-purple-600 text-xs font-bold mt-1">PARCEIROS</span>
      <span>Transportadoras e fornecedores para realizar a entrega dos produtos.</span>
    </li>
    <li class="flex items-start gap-3">
      <span class="bg-green-100 p-1 rounded text-green-600 text-xs font-bold mt-1">PAGAMENTOS</span>
      <span>Instituições financeiras e gateways para processar o pagamento.</span>
    </li>
    <li class="flex items-start gap-3">
      <span class="bg-red-100 p-1 rounded text-red-600 text-xs font-bold mt-1">LEGAL</span>
      <span>Autoridades judiciais ou governamentais, quando exigido por lei.</span>
    </li>
  </ul>
</div>`
  },
  {
    id: 'seguranca',
    title: 'Segurança dos dados',
    icon: 'Lock',
    content: `<div class="space-y-4">
  <p>Adotamos medidas técnicas e organizacionais rigorosas para proteger seus dados:</p>
  <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
    <div class="bg-gray-50 p-4 rounded-xl text-center">
      <p class="font-bold text-gray-800">Criptografia SSL</p>
      <p class="text-xs text-gray-500">Dados trafegam protegidos</p>
    </div>
    <div class="bg-gray-50 p-4 rounded-xl text-center">
      <p class="font-bold text-gray-800">Monitoramento 24/7</p>
      <p class="text-xs text-gray-500">Prevenção contra ataques</p>
    </div>
  </div>
  <p class="text-sm text-gray-600 bg-yellow-50 p-3 rounded-lg border border-yellow-100">Lembre-se: sua senha é pessoal e intransferível. Nunca a compartilhe com ninguém.</p>
</div>`
  },
  {
    id: 'direitos',
    title: 'Seus direitos (LGPD)',
    icon: 'UserCheck',
    content: `<div class="space-y-4">
  <p>De acordo com a LGPD, você tem direito a:</p>
  <ul class="grid grid-cols-1 md:grid-cols-2 gap-3">
    <li class="flex items-center gap-2 text-sm text-gray-600"><div class="w-1.5 h-1.5 rounded-full bg-purple-600 shrink-0"></div>Confirmar a existência de tratamento de dados</li>
    <li class="flex items-center gap-2 text-sm text-gray-600"><div class="w-1.5 h-1.5 rounded-full bg-purple-600 shrink-0"></div>Acessar seus dados pessoais</li>
    <li class="flex items-center gap-2 text-sm text-gray-600"><div class="w-1.5 h-1.5 rounded-full bg-purple-600 shrink-0"></div>Corrigir dados incompletos ou desatualizados</li>
    <li class="flex items-center gap-2 text-sm text-gray-600"><div class="w-1.5 h-1.5 rounded-full bg-purple-600 shrink-0"></div>Solicitar a anonimização ou bloqueio</li>
    <li class="flex items-center gap-2 text-sm text-gray-600"><div class="w-1.5 h-1.5 rounded-full bg-purple-600 shrink-0"></div>Revogar seu consentimento</li>
    <li class="flex items-center gap-2 text-sm text-gray-600"><div class="w-1.5 h-1.5 rounded-full bg-purple-600 shrink-0"></div>Solicitar a exclusão dos dados</li>
  </ul>
</div>`
  },
  {
    id: 'criancas',
    title: 'Privacidade infantil',
    icon: 'Baby',
    content: `<div class="space-y-4">
  <p>Embora vendamos produtos para crianças, nosso site é destinado a adultos.</p>
  <div class="bg-red-50 p-4 rounded-xl border border-red-100 text-red-800">
    <p class="font-bold mb-1">Atenção:</p>
    <p class="text-sm">Não coletamos intencionalmente dados pessoais de menores de 18 anos. Se você é menor de idade, deve usar o site apenas com a supervisão de um pai ou responsável.</p>
  </div>
</div>`
  },
  {
    id: 'retencao',
    title: 'Retenção de dados',
    icon: 'Clock',
    content: `<div class="space-y-4">
  <p>Mantemos seus dados pessoais apenas pelo tempo necessário para:</p>
  <ul class="list-disc list-inside space-y-2 text-gray-600 ml-4">
    <li>Cumprir as finalidades para as quais foram coletados</li>
    <li>Cumprir obrigações legais ou regulatórias</li>
    <li>Exercer direitos em processos judiciais, administrativos ou arbitrais</li>
  </ul>
</div>`
  },
  {
    id: 'contato',
    title: 'Fale com o DPO',
    icon: 'Mail',
    content: `<div class="space-y-4">
  <p>Se tiver dúvidas sobre como tratamos seus dados ou quiser exercer seus direitos, entre em contato com nosso Encarregado de Proteção de Dados (DPO):</p>
  <div class="bg-purple-600 text-white p-6 rounded-2xl shadow-lg shadow-purple-200">
    <p class="text-purple-200 text-sm mb-1">E-mail para contato</p>
    <p class="text-xl font-bold">contato@ArtesaoConectado.com.br</p>
    <div class="mt-4 pt-4 border-t border-purple-500/50">
      <p class="text-sm">Prazo de resposta: até 15 dias úteis, conforme previsto na LGPD.</p>
    </div>
  </div>
</div>`
  }
];

export const defaultTermsSections = [
  {
    id: 'apresentacao',
    title: 'Apresentação',
    icon: 'Info',
    content: `<div class="space-y-4">
  <p>A Artesão Conectado existe para oferecer uma experiência de compra prática, segura e transparente.</p>
  <p>Aqui explicamos, de forma simples, como nosso site funciona, quais são seus direitos e responsabilidades e como cuidamos das suas informações.</p>
  <p class="font-semibold text-purple-600 italic">Ao navegar, se cadastrar ou comprar na Artesão Conectado, você concorda com estes Termos de Serviço.</p>
  <p>Se ficar com qualquer dúvida, é só entrar em contato com a gente 😊</p>
</div>`
  },
  {
    id: 'quem-somos',
    title: 'Quem somos',
    icon: 'Building2',
    content: `<div class="space-y-4">
  <p>A Artesão Conectado é o nome fantasia da empresa:</p>
  <div class="bg-purple-50 p-6 rounded-2xl border border-purple-100">
    <p class="font-bold text-gray-800 text-lg">64.502.775 RICARDO GOMES DA SILVA</p>
    <p class="text-gray-600">CNPJ: 64.502.775/0001-48</p>
    <p class="text-gray-600">Sede: Jaú – SP</p>
    <p class="text-purple-600 font-medium mt-2">📧 E-mail de contato: contato@ArtesaoConectado.com.br</p>
  </div>
</div>`
  },
  {
    id: 'cadastro',
    title: 'Seu cadastro e conta',
    icon: 'UserCircle',
    content: `<div class="space-y-4">
  <p>Para comprar com a gente, você precisa criar uma conta. É rápido e fácil!</p>
  <ul class="list-disc list-inside space-y-2 text-gray-600 ml-4">
    <li>Você precisa ter 18 anos ou mais, ou estar acompanhado de um responsável legal.</li>
    <li>As informações do cadastro devem ser verdadeiras e atualizadas.</li>
    <li>Sua senha é secreta. Guarde-a com cuidado, pois você é responsável por tudo o que acontece na sua conta.</li>
  </ul>
  <p class="text-sm italic mt-2 text-gray-500">Se notar algo estranho na sua conta, avise a gente imediatamente!</p>
</div>`
  },
  {
    id: 'produtos',
    title: 'Produtos e disponibilidade',
    icon: 'Package',
    content: `<div class="space-y-4">
  <p>Trabalhamos duro para que as fotos, cores e descrições dos produtos sejam o mais fiéis possível à realidade.</p>
  <div class="bg-gray-50 p-4 rounded-xl border border-gray-100">
    <p class="font-bold text-gray-800 mb-2">Importante saber:</p>
    <ul class="space-y-2 text-sm text-gray-600">
      <li>As cores podem variar um pouco dependendo da tela do seu celular ou computador.</li>
      <li>Todos os produtos estão sujeitos à disponibilidade em estoque.</li>
      <li>Se você comprar algo que acabou no estoque por um erro do sistema, avisaremos você na hora e faremos o estorno integral do valor.</li>
    </ul>
  </div>
</div>`
  },
  {
    id: 'precos',
    title: 'Preços e promoções',
    icon: 'Tag',
    content: `<div class="space-y-4">
  <p>Os preços dos produtos podem mudar sem aviso prévio, mas o valor que vale é sempre aquele que aparece no momento em que você finaliza a compra no carrinho.</p>
  <ul class="space-y-2 text-gray-600">
    <li>• As promoções são válidas por tempo limitado ou enquanto durarem os estoques.</li>
    <li>• Cupons de desconto têm regras próprias e geralmente não são cumulativos.</li>
  </ul>
</div>`
  },
  {
    id: 'pagamento',
    title: 'Formas de pagamento',
    icon: 'CreditCard',
    content: `<div class="space-y-4">
  <p>Para sua segurança, todos os pagamentos são processados por empresas especializadas (como Mercado Pago, PagSeguro, etc).</p>
  <p>Aceitamos:</p>
  <div class="flex gap-4">
    <span class="bg-purple-100 text-purple-700 px-3 py-1 rounded-full text-sm font-bold">PIX</span>
    <span class="bg-purple-100 text-purple-700 px-3 py-1 rounded-full text-sm font-bold">Cartão de Crédito</span>
    <span class="bg-purple-100 text-purple-700 px-3 py-1 rounded-full text-sm font-bold">Boleto</span>
  </div>
  <p class="text-sm text-gray-500 mt-2">A Artesão Conectado não tem acesso aos dados do seu cartão de crédito.</p>
</div>`
  },
  {
    id: 'entrega',
    title: 'Entrega e frete',
    icon: 'Truck',
    content: `<div class="space-y-4">
  <p>Enviamos para todo o Brasil! O prazo e o valor do frete são calculados no carrinho, de acordo com o seu CEP.</p>
  <ul class="list-disc list-inside space-y-2 text-gray-600 ml-4">
    <li>O prazo começa a contar após a confirmação do pagamento.</li>
    <li>Certifique-se de preencher o endereço certinho. Se o pacote voltar por endereço errado, o novo frete será por sua conta.</li>
    <li>Fique de olho no código de rastreio que enviaremos para o seu e-mail.</li>
  </ul>
</div>`
  },
  {
    id: 'trocas',
    title: 'Trocas e devoluções',
    icon: 'RefreshCcw',
    content: `<div class="space-y-4">
  <p>Queremos que você ame sua compra! Mas se algo não der certo, você está protegido pela nossa Política de Trocas e Devoluções.</p>
  <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
    <div class="bg-gray-50 p-4 rounded-xl border border-gray-100">
      <p class="font-bold text-gray-800">Arrependimento (7 dias)</p>
      <p class="text-sm text-gray-600">Você tem até 7 dias corridos após receber o produto para desistir da compra. O produto deve estar sem uso, na embalagem original e com o lacre intacto.</p>
    </div>
    <div class="bg-gray-50 p-4 rounded-xl border border-gray-100">
      <p class="font-bold text-gray-800">Defeito (30 dias)</p>
      <p class="text-sm text-gray-600">Se o produto apresentar defeito de fabricação, você tem até 30 dias corridos para solicitar a troca.</p>
    </div>
  </div>
</div>`
  },
  {
    id: 'responsabilidades',
    title: 'Responsabilidades',
    icon: 'AlertTriangle',
    content: `<div class="space-y-4">
  <p>Esperamos que nossa relação seja sempre incrível, mas existem algumas regrinhas básicas do que <b>não é permitido</b> fazer no site:</p>
  <div class="bg-red-50 p-4 rounded-xl border border-red-100 text-red-800">
    <ul class="list-disc list-inside space-y-2 ml-2">
      <li>Fornecer dados falsos</li>
      <li>Tentar burlar o sistema de segurança</li>
      <li>Usar o site para atividades ilegais ou fraudulentas</li>
      <li>Copiar nosso conteúdo (textos, imagens) sem autorização</li>
    </ul>
  </div>
  <div>
    <p class="font-bold text-gray-800 mb-3">Se isso acontecer, a Artesão Conectado pode:</p>
    <ul class="list-disc list-inside space-y-1 text-gray-600 ml-4">
      <li>Cancelar pedidos</li>
      <li>Bloquear usuários</li>
      <li>Encerrar contas</li>
      <li>Tomar medidas legais, se necessário</li>
    </ul>
  </div>
</div>`
  },
  {
    id: 'propriedade',
    title: 'Propriedade intelectual',
    icon: 'ShieldCheck',
    content: `<div class="space-y-4">
  <p>Tudo que está no site (marca, textos, imagens, vídeos e identidade visual) pertence à Artesão Conectado ou aos seus parceiros.</p>
  <p class="font-bold text-red-600 bg-red-50 p-4 rounded-xl border border-red-100 inline-block">Não é permitido usar esse conteúdo sem autorização.</p>
</div>`
  },
  {
    id: 'privacidade',
    title: 'Privacidade e dados',
    icon: 'Lock',
    content: `<div class="space-y-4">
  <p>Usamos cookies e tecnologias semelhantes para melhorar sua experiência. Seus dados podem ser usados para:</p>
  <ul class="space-y-2 text-gray-600">
    <li>• Processar pedidos</li>
    <li>• Entrar em contato com você</li>
    <li>• Enviar ofertas, novidades e comunicações</li>
  </ul>
  <p class="font-semibold text-purple-600">Tudo isso é feito conforme a Lei Geral de Proteção de Dados (LGPD).</p>
  <p class="text-sm italic">Para mais detalhes, consulte nossa Política de Privacidade.</p>
</div>`
  },
  {
    id: 'alteracoes',
    title: 'Alterações nos termos',
    icon: 'FileEdit',
    content: `<div class="space-y-4">
  <p>Estes Termos podem ser atualizados a qualquer momento.</p>
  <p class="bg-purple-50 p-4 rounded-xl text-purple-800 font-medium">Sempre que isso acontecer, a nova versão será publicada no site.</p>
</div>`
  },
  {
    id: 'lei',
    title: 'Lei aplicável e foro',
    icon: 'Gavel',
    content: `<div class="space-y-4">
  <p>Estes Termos seguem as leis brasileiras.</p>
  <p>Em caso de disputa, fica eleito o foro da comarca de <span class="font-bold text-purple-600">Jaú – SP</span>.</p>
</div>`
  },
  {
    id: 'aceitacao',
    title: 'Aceitação dos termos',
    icon: 'CheckCircle2',
    content: `<div class="space-y-4">
  <p>Ao realizar as seguintes ações no site, você declara que leu, entendeu e concorda com estes Termos de Serviço:</p>
  <ul class="grid grid-cols-1 md:grid-cols-3 gap-4">
    <li class="bg-gray-50 p-4 rounded-xl text-center font-medium text-gray-700 border border-gray-100">Acessar o site</li>
    <li class="bg-gray-50 p-4 rounded-xl text-center font-medium text-gray-700 border border-gray-100">Criar uma conta</li>
    <li class="bg-gray-50 p-4 rounded-xl text-center font-medium text-gray-700 border border-gray-100">Finalizar uma compra</li>
  </ul>
</div>`
  }
];