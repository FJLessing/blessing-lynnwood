import { Language } from '../../services/language';

export interface PolicyRule {
  text?: string;
  /** Bold in the source document; follows `text` when a rule has both. */
  important?: string;
}

export interface PolicySection {
  heading: string;
  rules: PolicyRule[];
}

/**
 * Rules are verbatim from docs/legal-source/house-rules-{en,af}.docx, grouped under
 * our own headings. Keep them in step with the House Rules PDFs.
 */
export const POLICY_SECTIONS: Record<Language, PolicySection[]> = {
  en: [
    {
      heading: 'Bookings and cancellations',
      rules: [
        {
          text: 'Confirmed bookings may only be cancelled by providing prior written notice no later than the date specified in your booking terms upon confirmation of the booking.',
        },
        {
          important: 'Cancellation of bookings shall be dealt with strictly according to the conditions of a confirmed booking. In case of a cancellation, the confirmed tariff remains due and/or a deposit will be forfeited in accordance with the confirmed booking terms.',
        },
      ],
    },
    {
      heading: 'Arrival and departure',
      rules: [
        {
          text: 'Arrival time is 14:00 and departure time is 11:00. Please make special arrangements for arrivals after 19:00. Notification of your expected arrival time will be appreciated.',
        },
        {
          text: 'You will be welcomed in person, shown to the accommodation, and provided with keys. Upon departure please leave the keys inside the accommodation. Simply lock the security gate behind you.',
        },
        {
          text: 'Please leave the accommodation in the condition in which you found it.',
        },
      ],
    },
    {
      heading: 'Wi-Fi and backup power',
      rules: [
        {
          text: 'Wi-Fi is free and available throughout the premises.',
        },
        {
          text: 'In the event of load shedding, a backup emergency generator is available on request during the day from 06:00, and at night from 18:00 to 22:00. Rooms are fitted with rechargeable light bulbs.',
        },
      ],
    },
    {
      heading: 'Security and access',
      rules: [
        {
          text: 'A mobile number for opening and closing the entrance gate may be provided in the discretion of the owner. This is for the exclusive use of tenants and may not be shared with anyone else. Access to the number will be cancelled in the event of misuse or any inappropriate conduct in the premises.',
        },
        {
          text: 'The alarm system beams around the buildings are activated at 22:00 for security and deactivated at 05:00. Please make prior arrangements, if you need to enter or leave the premises in this period.',
        },
        {
          text: 'The security gate providing access to the accommodation must remain locked at all times for security purposes when tenants enter or leave.',
        },
        {
          text: 'Access routes to and from Lynnwood Gardens Estate are restricted to the Kings Highway-, Rosemary- and Rodericks street entrances between 22:00 and 06:00. Identification in the form of a driving licence may be required.',
        },
      ],
    },
    {
      heading: 'House rules',
      rules: [
        {
          text: 'Smoking is not permitted inside the flat, on the front porch, or on the stairs. The braai (BBQ) area is ideally suited for this purpose.',
        },
        {
          text: 'Pets are not allowed.',
        },
        {
          text: 'No parties or social gatherings are permitted on the premises.',
        },
        {
          text: 'Please keep noise levels down (including loud music and conversation) between 23:00 and 05:00 so that it is not audible outside the accommodation. Any serious violation may result in the owner, in his discretion, asking you to leave the premises with your hereby agreed prior irrevocable consent.',
        },
      ],
    },
    {
      heading: 'Guests and parking',
      rules: [
        {
          text: 'Irrespective of unoccupied beds or bed space available in the unit, no persons other than the tenants disclosed in the confirmed booking and no visitors are allowed to stay over without the prior written approval and with or without conditions of the owner. The owner reserves the right, in his discretion, to charge R400 per additional person per day in case of a transgression of this rule.',
        },
        {
          text: 'Please use only the designated parking area. Park in a manner that allows other vehicles to move freely outside the parking space.',
          important: 'Only one vehicle per booking can be accommodated on site.',
        },
      ],
    },
    {
      heading: 'Damage and liability',
      rules: [
        {
          important: 'The accommodation and its equipment are used at your own risk. The person who made the booking is responsible for any damage caused. Repair or replacement costs will be determined at our sole discretion.',
        },
        {
          important: 'The owner accepts no liability for damage, loss of property, or personal injury to any tenant or visitor during their stay. The person who made the booking irrevocably indemnifies the owner jointly and severally against any claims for such damage or injury, regardless of how it occurred. Take care not to slip on loose rugs or wet stairs. Use gas and electrical equipment with due care to avoid injury, inhalation or fire.',
        },
      ],
    },
    {
      heading: 'Regulations',
      rules: [
        {
          text: 'Tenants and their visitors are subject to all City of Tshwane municipal regulations, and the rules of the Lynnwood Gardens Estate apply to everyone. These are available on request.',
        },
      ],
    },
  ],
  af: [
    {
      heading: 'Besprekings en kansellasies',
      rules: [
        {
          text: 'Bevestigde besprekings kan slegs gekanselleer word met minstens vooraf skriftelike kennisgewing, nie later as die datum vermeld in die voorwaardes van jou bespreking nie.',
        },
        {
          important: 'Kansellasie van besprekings sal streng volgens die voorwaardes van ’n bevestigde bespreking hanteer word. Ingeval van ’n kansellasie bly die bevestigde tarief verskuldig en/of enige deposito word verbeur soos bepaal in die bevestigde bespreking voorwaardes.',
        },
      ],
    },
    {
      heading: 'Aankoms en vertrek',
      rules: [
        {
          text: 'Aankomstyd 14h00 en vertrektyd 11h00. Tref asseblief spesiale reëlings vir aankoms na 19h00. Kennis van die verwagte aankomstyd sal waardeer word.',
        },
        {
          text: 'U sal persoonlik verwelkom, tot die kamer toegelaat en van sleutels voorsien word. By vertrek kan u die sleutels in die woonstel laat en slegs die ysterhek agter u sluit.',
        },
        {
          text: 'Ons sal dit waardeer indien u, met u vertrek, die woonstel in die toestand sal laat waarin u dit gevind het.',
        },
      ],
    },
    {
      heading: 'WiFi en rugsteunkrag',
      rules: [
        {
          text: 'WiFi is gratis en beskikbaar oral op die perseel.',
        },
        {
          text: 'In geval van beurtkrag, is ’n rugsteun noodgenerator beskikbaar gedurende die dag vanaf 06h00 op aanvraag en snags van 18h00 tot 22h00. Vertrekke is toegerus met herlaaibare ligte.',
        },
      ],
    },
    {
      heading: 'Sekuriteit en toegang',
      rules: [
        {
          text: '’n Selnommer vir oop en toemaak van die ingangshek word in die diskresie van die eienaar verskaf. Dit is vir uitsluitlike gebruik van inwoners en mag nie beskikbaar gestel word aan enigiemand anders nie. Die toegang tot die nommer sal gekanselleer word ingeval van misbruik of onaanvaarbare gedrag in die perseel.',
        },
        {
          text: 'Die strale (beams) van die alarmstelsel word 22h00 snags rondom die geboue aangeskakel vir sekuriteit en weer soggens om 05h00 afgeskakel. Indien u gedurende daardie tyd nodig het om die perseel binne te kom of te verlaat moet u asseblief vooraf reëlings tref.',
        },
        {
          text: 'Die ysterhek wat toegang tot die woonstel verleen moet te alle tye gesluit bly vir sekuriteitsdoeleindes wanneer inwoners die woonstel binnekom of verlaat.',
        },
        {
          text: 'Die Lynnwood Gardens Estate se toegangsroetes na en van die landgoed word van 22h00 snags tot 06h00 soggens beperk tot die Kings Highway-, Rosemary- en Rodericks straat ingange. Identifikasie by wyse van ’n bestuurslisensie kan dalk vereis word.',
        },
      ],
    },
    {
      heading: 'Huisreëls',
      rules: [
        {
          text: 'Rook word nie in die woonstel, op die stoep voor die woonstel of die trappe toegelaat nie. Die braai area is ideaal daarvoor geskik.',
        },
        {
          text: 'Troeteldiere word nie toegelaat nie.',
        },
        {
          text: 'Geen partytjies of gesellighede word op die perseel toegelaat nie.',
        },
        {
          text: 'Demp asseblief tussen 23h00 en 05h00 snags enige harde geluide, harde musiek, geselskap of ander geraas sodat dit nie buite die woonstel hoorbaar is nie. Enige ernstige oortreding hiervan mag die eienaar, in sy uitsluitlike diskresie, noop om u te vra om die perseel te verlaat met u hiermee ooreengekome onherroeplike instemming.',
        },
      ],
    },
    {
      heading: 'Gaste en parkering',
      rules: [
        {
          text: 'Ongeag of daar ongebruikte beddens of bedspasie beskikbaar is in die eenheid, word slegs die inwoners ingesluit in die bevestigde bespreking en geen besoekers toegelaat om oor te slaap sonder die voorafgaande skriftelike goedkeuring met of sonder voorwaardes van die eienaar. Die eienaar reserveer die reg om in geval van oortreding van hierdie reël, in sy diskresie, R400 per ekstra persoon per dag te hef.',
        },
        {
          text: 'Maak asseblief uitsluitlik gebruik van die parkeer area aangewys. Parkeer asseblief so dat ander voertuie die ruimte buite die parkeer area vrylik kan gebruik.',
          important: 'Slegs een voertuig per bespreking kan akkommodeer word op die perseel.',
        },
      ],
    },
    {
      heading: 'Skade en aanspreeklikheid',
      rules: [
        {
          important: 'Die woonstel en toerusting in die woonstel word op eie risiko gebruik en die persoon wat die bespreking gedoen het is verantwoordelik vir enig skade aangerig. Die herstelkoste of vervangswaarde van beskadigde items sal bepaal word in die eienaar se uitsluitlike diskresie.',
        },
        {
          important: 'Die eienaar aanvaar nie enige aanspreeklikheid vir skade, verlies aan eiendom of persoonlike besering van enige inwoner of besoeker van ’n inwoner tydens hulle teenwoordigheid op die eiendom nie. Die persoon wat die bespreking gedoen het stel die eienaar onherroeplik skadeloos teen enige eis van enige persoon vir sodanige skade of besering ongeag hoe dit opgedoen is. Wees versigtig om nie te gly op die los matte of trappe as dit nat is nie en gebruik gas en elektriese toerusting met die nodige sorg om beserings, inademing of brand te vermy.',
        },
      ],
    },
    {
      heading: 'Regulasies',
      rules: [
        {
          text: 'Inwoners en hulle besoekers is onderhewig aan alle City of Tshwane munisipale regulasies en die reëls van die Lynnwood Gardens Estate is van toepassing op almal. Beskikbaar op aanvraag.',
        },
      ],
    },
  ],
};
