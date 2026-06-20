# TRC Meeting Minutes Ingestion Review

- Document: 1988-2025 USGA TRC Meeting Minutes (English)
- Profile: trc_meeting_minutes
- Source PDF: data/raw-documents/1988-2025 USGA TRC Meeting Minutes (English).pdf
- Extracted text: data/processed/cleaned/1988-2025-USGA-TRC-Meeting-Minutes-English.cleaned.txt
- Meetings detected: 26
- Proposals detected: 153
- Resolutions detected: 132
- Chunks generated: 153
- Warnings: 50

## Warnings

- duplicate_proposal_id (meeting 24, proposal 151, unit trc-october-22-2024-from-10am-to-12pm-proposal-1): Duplicate proposal id Proposal #1.
- duplicate_proposal_id (meeting 23, proposal 148, unit trc-february-4-2024-from-9-00-am-to-1-15-pm-proposal-1): Duplicate proposal id Proposal #1.
- proposal_missing_resolution (meeting 2, proposal 14, unit trc-october-14-1995-proposal-0): Proposal has no detected resolution section.
- proposal_missing_resolution (meeting 2, proposal 15, unit trc-october-14-1995-proposal-1): Proposal has no detected resolution section.
- proposal_missing_resolution (meeting 2, proposal 16, unit trc-october-14-1995-proposal-2): Proposal has no detected resolution section.
- proposal_missing_resolution (meeting 4, proposal 18, unit trc-11-26-97-8-00-a-m-6-40-p-m-proposal-0): Proposal has no detected resolution section.
- proposal_suspiciously_short (meeting 4, proposal 18, unit trc-11-26-97-8-00-a-m-6-40-p-m-proposal-0): Proposal text is suspiciously short (6 words).
- proposal_missing_resolution (meeting 4, proposal 19, unit trc-11-26-97-8-00-a-m-6-40-p-m-proposal-1): Proposal has no detected resolution section.
- proposal_missing_resolution (meeting 4, proposal 20, unit trc-11-26-97-8-00-a-m-6-40-p-m-proposal-2): Proposal has no detected resolution section.
- proposal_missing_resolution (meeting 4, proposal 21, unit trc-11-26-97-8-00-a-m-6-40-p-m-proposal-3): Proposal has no detected resolution section.
- proposal_missing_resolution (meeting 4, proposal 22, unit trc-11-26-97-8-00-a-m-6-40-p-m-proposal-4): Proposal has no detected resolution section.
- proposal_missing_resolution (meeting 4, proposal 23, unit trc-11-26-97-8-00-a-m-6-40-p-m-proposal-5): Proposal has no detected resolution section.
- proposal_missing_resolution (meeting 4, proposal 24, unit trc-11-26-97-8-00-a-m-6-40-p-m-proposal-6): Proposal has no detected resolution section.
- proposal_missing_resolution (meeting 4, proposal 25, unit trc-11-26-97-8-00-a-m-6-40-p-m-proposal-7): Proposal has no detected resolution section.
- proposal_missing_resolution (meeting 4, proposal 26, unit trc-11-26-97-8-00-a-m-6-40-p-m-proposal-8): Proposal has no detected resolution section.
- proposal_missing_resolution (meeting 4, proposal 27, unit trc-11-26-97-8-00-a-m-6-40-p-m-proposal-9): Proposal has no detected resolution section.
- proposal_missing_resolution (meeting 4, proposal 28, unit trc-11-26-97-8-00-a-m-6-40-p-m-proposal-10): Proposal has no detected resolution section.
- proposal_missing_resolution (meeting 4, proposal 29, unit trc-11-26-97-8-00-a-m-6-40-p-m-proposal-11): Proposal has no detected resolution section.
- proposal_missing_resolution (meeting 4, proposal 30, unit trc-11-26-97-8-00-a-m-6-40-p-m-proposal-12): Proposal has no detected resolution section.
- proposal_missing_resolution (meeting 4, proposal 31, unit trc-11-26-97-8-00-a-m-6-40-p-m-proposal-13): Proposal has no detected resolution section.
- proposal_missing_resolution (meeting 4, proposal 32, unit trc-11-26-97-8-00-a-m-6-40-p-m-proposal-14): Proposal has no detected resolution section.
- proposal_missing_resolution (meeting 4, proposal 33, unit trc-11-26-97-8-00-a-m-6-40-p-m-proposal-15): Proposal has no detected resolution section.
- proposal_missing_resolution (meeting 4, proposal 34, unit trc-11-26-97-8-00-a-m-6-40-p-m-proposal-16): Proposal has no detected resolution section.
- proposal_missing_resolution (meeting 4, proposal 35, unit trc-11-26-97-8-00-a-m-6-40-p-m-proposal-17): Proposal has no detected resolution section.
- proposal_suspiciously_short (meeting 4, proposal 35, unit trc-11-26-97-8-00-a-m-6-40-p-m-proposal-17): Proposal text is suspiciously short (14 words).
- proposal_missing_resolution (meeting 4, proposal 36, unit trc-11-26-97-8-00-a-m-6-40-p-m-proposal-18): Proposal has no detected resolution section.
- proposal_suspiciously_short (meeting 4, proposal 36, unit trc-11-26-97-8-00-a-m-6-40-p-m-proposal-18): Proposal text is suspiciously short (7 words).
- proposal_missing_resolution (meeting 4, proposal 37, unit trc-11-26-97-8-00-a-m-6-40-p-m-proposal-19): Proposal has no detected resolution section.
- proposal_missing_resolution (meeting 4, proposal 38, unit trc-11-26-97-8-00-a-m-6-40-p-m-proposal-20): Proposal has no detected resolution section.
- proposal_missing_resolution (meeting 4, proposal 39, unit trc-11-26-97-8-00-a-m-6-40-p-m-proposal-21): Proposal has no detected resolution section.
- proposal_missing_resolution (meeting 4, proposal 40, unit trc-11-26-97-8-00-a-m-6-40-p-m-proposal-22): Proposal has no detected resolution section.
- proposal_missing_resolution (meeting 4, proposal 41, unit trc-11-26-97-8-00-a-m-6-40-p-m-proposal-23): Proposal has no detected resolution section.
- proposal_missing_resolution (meeting 4, proposal 42, unit trc-11-26-97-8-00-a-m-6-40-p-m-proposal-24): Proposal has no detected resolution section.
- proposal_missing_resolution (meeting 5, proposal 43, unit trc-november-16-1998-proposal-0): Proposal has no detected resolution section.
- proposal_missing_resolution (meeting 6, proposal 44, unit trc-october-15-1999-proposal-0): Proposal has no detected resolution section.
- proposal_missing_resolution (meeting 6, proposal 45, unit trc-october-15-1999-proposal-1): Proposal has no detected resolution section.
- proposal_missing_resolution (meeting 6, proposal 46, unit trc-october-15-1999-proposal-2): Proposal has no detected resolution section.
- proposal_missing_resolution (meeting 6, proposal 47, unit trc-october-15-1999-proposal-3): Proposal has no detected resolution section.
- proposal_missing_resolution (meeting 6, proposal 48, unit trc-october-15-1999-proposal-4): Proposal has no detected resolution section.
- proposal_missing_resolution (meeting 6, proposal 49, unit trc-october-15-1999-proposal-5): Proposal has no detected resolution section.
- proposal_missing_resolution (meeting 6, proposal 51, unit trc-october-15-1999-proposal-7): Proposal has no detected resolution section.
- proposal_missing_resolution (meeting 6, proposal 54, unit trc-october-15-1999-proposal-10): Proposal has no detected resolution section.
- proposal_missing_resolution (meeting 6, proposal 56, unit trc-october-15-1999-proposal-12): Proposal has no detected resolution section.
- proposal_missing_resolution (meeting 6, proposal 57, unit trc-october-15-1999-proposal-13): Proposal has no detected resolution section.
- proposal_missing_resolution (meeting 12, proposal 117, unit trc-october-16-2005-from-7-00-p-m-october-17-2005-ended-12-30-p-m-proposal-0): Proposal has no detected resolution section.
- proposal_missing_resolution (meeting 12, proposal 118, unit trc-october-16-2005-from-7-00-p-m-october-17-2005-ended-12-30-p-m-proposal-1): Proposal has no detected resolution section.
- proposal_extremely_long (meeting 12, proposal 119, unit trc-october-16-2005-from-7-00-p-m-october-17-2005-ended-12-30-p-m-proposal-2): Proposal text is extremely long (1347 words).
- proposal_extremely_long (meeting 17, proposal 142, unit trc-november-9-2012-from-1-30-p-m-4-00-p-m-hawaii-time-proposal-0): Proposal text is extremely long (1162 words).
- proposal_missing_resolution (meeting 20, proposal 145, unit trc-november-10-2017-from-2-00pm-to-3-30pm-proposal-0): Proposal has no detected resolution section.
- proposal_missing_resolution (meeting 22, proposal 147, unit trc-october-5-2021-from-10-15am-to-1-30pm-proposal-0): Proposal has no detected resolution section.

## Meetings

| # | Title | Date | Location | Proposals |
| --- | --- | --- | --- | --- |
| 0 | MINUTES OF THE FIRST TRUTH RESEARCH CONFERENCE | 4th - 6th July, 1988 | Garden Grove, California, USA | 7 |
| 1 | MINUTES OF THE SECOND TRUTH RESEARCH CONFERENCE | 12th – 14th January 1990 | Pacifica, California, USA, | 7 |
| 2 | MINUTES OF THE TRUTH RESEARCH COMMITTEE MEETING | October 14, 1995 | Garden Grove Church | 3 |
| 3 | MINUTES OF THE TRUTH RESEARCH COMMITTEE MEETING | July 27, 1997 | Philadelphia Church | 1 |
| 4 | MINUTES OF THE TRUTH RESEARCH COMMITTEE MEETING | 11/26/97, 8:00 a.m. ~ 6:40 p.m. | Dallas church | 25 |
| 5 | MINUTES OF THE TRUTH RESEARCH COMMITTEE MEETING | November 16, 1998 | Elizabeth Church | 1 |
| 6 | MINUTES OF THE TRUTH RESEARCH COMMITTEE MEETING | October 15, 1999 | Elizabeth Church | 15 |
| 7 | MINUTES OF THE TRUTH RESEARCH COMMITTEE MEETING | October 6, 2000 | Baldwin Park Church, California | 9 |
| 8 | MINUTES OF THE TRUTH RESEARCH COMMITTEE MEETING | October 5, 2001 | Garden Grove Church, California | 12 |
| 9 | MINUTES OF THE TRUTH RESEARCH COMMITTEE MEETING | October 7, 2002 | Irvine Church, California | 13 |
| 10 | MINUTES OF THE TRUTH RESEARCH COMMITTEE MEETING | April 13-14, 2003 | Philadelphia Church, Pennsylvania | 11 |
| 11 | MEETING MINUTES OF THE USGA TRUTH RESEARCH COMMITTEE | April 4, 2004 from 7:00 p.m. - April 5, 2004 ended 11:00 a.m. | Baldwin Park Church, California | 13 |
| 12 | MEETING MINUTES OF THE USGA TRUTH RESEARCH COMMITTEE | October 16, 2005 from 7:00 p.m. – October 17, 2005 ended 12:30 p.m. | Elizabeth Church, New Jersey | 3 |
| 13 | MEETING MINUTES OF THE USGA TRUTH RESEARCH COMMITTEE | April 2, 2006 from 2:00 p.m. – 6:30 p.m. | Garden Grove Church, California | 10 |
| 14 | MEETING MINUTES OF THE USGA TRUTH RESEARCH COMMITTEE | July 13, 2008 from 1:30 p.m. ~ 5:30 p.m. | Irvine Church, California | 5 |
| 15 | MEETING MINUTES OF THE USGA TRUTH RESEARCH COMMITTEE | August 6, 2009 from 3:20 p.m. ~ 5:00 p.m. (East Standard Time) |  | 2 |
| 16 | MEETING MINUTES OF THE USGA TRUTH RESEARCH COMMITTEE | November 12, 2010 from 1:30 p.m. ~ 4:00 p.m. (East Standard Time) |  | 5 |
| 17 | MEETING MINUTES OF THE USGA TRUTH RESEARCH COMMITTEE | November 9, 2012 from 1:30 p.m. ~ 4:00 p.m. Hawaii Time) |  | 1 |
| 18 | MEETING MINUTES OF THE USGA TRUTH RESEARCH COMMITTEE | November 8, 2013 from 1:30 p.m. ~ 3:15 p.m. Pacific Time) |  | 1 |
| 19 | MEETING MINUTES OF THE USGA TRUTH RESEARCH COMMITTEE | November 7, 2014 from 1:30 p.m. ~ 3:15 p.m. Pacific Time) |  | 1 |
| 20 | MEETING MINUTES OF THE USGA TRUTH RESEARCH COMMITTEE | November 10, 2017 from 2:00PM to 3:30PM | True Jesus Church in Dallas | 1 |
| 21 | MEETING MINUTES OF THE USGA TRUTH RESEARCH COMMITTEE | November 9, 2018 from 2:00PM to 4:00PM | True Jesus Church in Hillsborough | 1 |
| 22 | MEETING MINUTES OF THE USGA TRUTH RESEARCH COMMITTEE | October 5, 2021 from 10:15AM to 1:30PM |  | 1 |
| 23 | MEETING MINUTES OF THE USGA TRUTH RESEARCH COMMITTEE | February 4, 2024 from 9:00 AM to 1:15 PM |  | 3 |
| 24 | MEETING MINUTES OF THE USGA TRUTH RESEARCH COMMITTEE | October 22, 2024 from 10AM to 12PM |  | 1 |
| 25 | MEETING MINUTES OF THE USGA TRUTH RESEARCH COMMITTEE | October 21, 2025 from 10 AM to 1: 35 PM |  | 1 |

## Proposals

| # | Proposal ID | Title | Pages | Resolution? | Words | Warnings |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | TR001 | Review the draft of “Believer’s Guide to Daily Living” | 7-7 | yes | 22 | 0 |
| 1 | TR002 | The history of the True Jesus Church as was presented to the Honolulu Church by Dn. Shea. In the history it was said that the Holy Spirit first poured down to California Azuza Church and then went to Mainland China. Bible says Holy Spirit comes from East to West, NOT West to East. (References: Is. 43:5, 49:12; Ezek. 43:2, 47:1; Mt. 24:27) | 7-8 | yes | 292 | 0 |
| 2 | TR003 | The term ‘pastor’ is not appropriate when addressing a full-time minister in the True Jesus Church, U.S.A. | 8-8 | yes | 66 | 0 |
| 3 | TR004 | If a member has legally divorced his/her excommunicated spouse due to adultery or non-member spouse due to adultery but living with the same spouse later on, how is the church going to handle this matter? | 8-9 | yes | 189 | 0 |
| 4 | TR005 | Can the marriage ceremony between a Church Member and a non- TJC Christian be held in the chapel of the True Jesus Church. | 9-9 | yes | 121 | 0 |
| 5 | TR006 | Is the matrimonial ceremony allowed to be held in the church for the female member who intends to remarry after divorcing her excommunicated spouse due to adultery or non-member spouse due to adultery? (Elizabeth). A determination be made pertaining to the permissibility of matrimonial services for those church members who are either divorced or remarried in our church chapel. | 9-9 | yes | 106 | 0 |
| 6 | TR008 | Systemize the contents of “The Five Essential Doctrines” of our church. | 9-10 | yes | 99 | 0 |
| 7 | TR007 | Study and discern the Holy Spirit and speaking in tongues in different denominations. | 11-12 | yes | 494 | 0 |
| 8 | TR009 | Study the organization and offices of the early church and our present day church. | 12-12 | yes | 53 | 0 |
| 9 | TR010 | (A) The permissibility of a Deaconess to perform the Holy Communion, the Water Baptism, or laying of hands. (B) The permissibility of a minister who has not received the Holy Spirit to perform Holy Sacraments | 13-13 | yes | 139 | 0 |
| 10 | TR011 | The permissibility of using the name of “Jehovah”. | 13-13 | yes | 90 | 0 |
| 11 | TR012 | Designate the times when the Sabbath Day begins and ends. | 13-14 | yes | 424 | 0 |
| 12 | TR013 | The permissibility of cremation | 14-14 | yes | 47 | 0 |
| 13 | TR014 | The permissibility of abortion. | 14-15 | yes | 136 | 0 |
| 14 |  | QUALIFICATIONS OF A TRUE CHURCH | 16-17 | no | 222 | 1 |
| 15 |  | THE “ONE” AND “ONLY” TRUE CHURCH | 17-18 | no | 400 | 1 |
| 16 |  | OUR ATTITUDE TOWARDS OTHER DENOMINATIONS | 18-18 | no | 119 | 1 |
| 17 |  | Items of Discussion | 19-21 | yes | 813 | 0 |
| 18 |  | Definition of fasting and praying | 22-22 | no | 6 | 2 |
| 19 |  | Fasting means to abstain from food and drink. Fasting can be one meal, two meals or an all day event, or for a specified number of days. In principle, one must abstain from food and drink during the period of fasting and prayer (Jon. 3:5-7). For example: If you fast in the morning you should skip breakfast until your next meal. If you intend to fast for two meals, you should not eat breakfast and lunch nor drink water. However, if you want | 22-22 | no | 97 | 1 |
| 20 |  | You may not choose to fast if you have a health problem or due to special circumstances. But you can certainly join in the prayer. | 22-22 | no | 26 | 1 |
| 21 |  | Fasting is a personal commitment to God, a time of devotion and supplication for God mercy and grace, privately. (Mt. 6:16-18) II. The issue of divorce and remarriage | 22-22 | no | 29 | 1 |
| 22 |  | The principle of marriage: Believers must respect and honor their marriage. What God has joined together, let not man separate (Mk. 10:7-9). Husband and wife should live joyfully; husband must love his wife, and wife must submit to her husband (Ecc. 9:9; Eph. 5:22-23, 33). A wife must observe her chaste conduct and be submissive; in the same manner, the husband must live with his wife with understanding, giving honor to | 22-22 | no | 76 | 1 |
| 23 |  | Husband and wife must be faithful to each other till the end. If they encounter marital problems, they should resort to prayer faithfully seeking God help; meanwhile examining themselves. They should also seek counseling from church ministers, if necessary. Neither of them should initiate separation or divorce proceedings. | 22-22 | no | 49 | 1 |
| 24 |  | The two conditions permitting divorce are: | 22-22 | no | 58 | 1 |
| 25 |  | Can a divorcee remarry? | 23-23 | no | 33 | 1 |
| 26 |  | With the exception of condition II.D, a believing spouse who remarries commits adultery; s(he) who marries the divorcee also commits adultery (Mt. 5:32; 19:9; Mk. 10:7-9). | 23-23 | no | 27 | 1 |
| 27 |  | The wedding of believers under Condition D is inappropriate to take place in the chapel. However, they may request the church to hold a special service in their homes. | 23-23 | no | 30 | 1 |
| 28 |  | Believers who are permitted to remarry under Condition II.D, will not be ordained as ministers. For other positions, such as, as board members, sermon leaders, religious teachers, fellowship coordinators, and the like, the church committee may carefully evaluate and consider their qualifications if they have acquired the level of virtues and spirituality. | 23-23 | no | 63 | 1 |
| 29 |  | The teachings of the Bible: | 23-23 | no | 40 | 1 |
| 30 |  | Guiding principles: If an act of fornication has taken place, the church should render appropriate counseling to the couple, exhort them to repent and marry each other. The couple are forbidden to hold their wedding in the chapel. | 23-23 | no | 39 | 1 |
| 31 |  | Sex before engagement: | 23-24 | no | 216 | 1 |
| 32 |  | Sex after engagement: | 24-24 | no | 102 | 1 |
| 33 |  | If a believer commits an act of homosexuality, according to Romans 1:26-27 and Leviticus 18:22; 20:13, the church should excommunicate the offender. | 24-24 | no | 23 | 1 |
| 34 |  | If the offender commits the act out of ignorance, the church will counsel the offender. If the offender continues to sin, the offender will be excommunicated. | 24-24 | no | 27 | 1 |
| 35 |  | If the problem is purely psychological without sexual activity, s(he) should be counseled. | 24-24 | no | 14 | 2 |
| 36 |  | Principles in dealing with church funds | 24-24 | no | 7 | 2 |
| 37 |  | A church is a non-profit organization. Therefore, any investment for the purpose of gains and profits is against church standing. | 24-24 | no | 21 | 1 |
| 38 |  | The collections of the General Assembly are derived from the donations of the churches. The funds are utilized for ministerial and other sacred works. Any surplus should be put into use for helping underdeveloped churches, church construction, hiring permanent staff, or assisting new developing areas. | 24-24 | no | 46 | 1 |
| 39 |  | Any investments do involve risks. But church funds should be kept in safe custody of institutions that do not involve high risks. | 24-24 | no | 23 | 1 |
| 40 |  | Church growth is dependent upon the power of God (Ac. 3:6). As the temple of God is called a house of prayer, church growth, therefore, should not be prone to profit and gain (Mt. 21:12-13). | 24-24 | no | 36 | 1 |
| 41 |  | Past history of mismanagement of funds in similar situations should be a lesson to us. VI. Dealing with believers who become members of other denominations A. Principles: A believer shall be excommunicated if (s)he intentionally shows resistance against the general situation, rebels against the church, creates chaos and becomes a member of | 24-25 | no | 72 | 1 |
| 42 |  | Handling methods: | 25-25 | no | 249 | 1 |
| 43 |  | 1. Definitions of “Adultery” and Fornication” | 26-28 | no | 929 | 1 |
| 44 |  | The principle of marriage: Believers must respect and honor their marriage. What God has joined together, let not man separate (Mk. 10:7-9). Husband and wife should live joyfully; husband must love his wife, and wife must submit to her husband (Ecc. 9:9; Eph. 5:22-23, 33). A wife must observe her chaste conduct and be submissive; in the same manner, the husband must live with his wife with understanding, giving honor to her (1 | 29-29 | no | 76 | 1 |
| 45 |  | Husband and wife must be faithful to each other till the end. If they encounter marital problems, they should resort to prayer faithfully seeking God help; meanwhile examining themselves. They should also seek counseling from church ministers, if necessary. Neither of them should initiate separation or divorce proceedings. | 29-29 | no | 49 | 1 |
| 46 |  | The two conditions permitting divorce are: | 29-29 | no | 58 | 1 |
| 47 |  | Can a divorcee remarry? | 29-29 | no | 33 | 1 |
| 48 |  | With the exception of condition II.D, a believing spouse who remarries commits adultery; s(he) who marries the divorcee also commits adultery (Mt. 5:32; 19:9; Mk. 10:7-9). | 29-29 | no | 27 | 1 |
| 49 |  | The wedding of believers under Condition D is inappropriate to take place in the chapel. However, they may request the church to hold a special service in their homes. | 29-29 | no | 30 | 1 |
| 50 |  | Believers who are permitted to remarry under Condition II.D, will not be ordained as ministers. For other positions, such as, as board members, sermon leaders, religious teachers, fellowship coordinators, and the like, the church committee may carefully evaluate and consider their qualifications if they have acquired the level of virtues and spirituality. | 29-30 | yes | 252 | 0 |
| 51 |  | The basis of the unity of the church is to become one in the Truth: There is only one body of Christ (church) and one Holy Spirit. God is one: one Lord, one faith, one baptism (Eph 4:3~6, 13; 1 Cor 12:4~12). | 30-30 | no | 43 | 1 |
| 52 |  | Our attitude toward ecumenical movement: | 30-30 | yes | 196 | 0 |
| 53 |  | Therefore, the commemoration of memorial services is to be avoided on the Sabbath. If it is inevitable that the memorial service must be held on a Sabbath, it should be held after all the church activities are completed. | 30-31 | yes | 122 | 0 |
| 54 |  | Suggestion to include the following explanation of the Holy Spirit under the 5th article: “To believe that the Holy Spirit is the Spirit of the Lord Jesus Christ, the one true God. Receiving the Holy Spirit is a guarantee of the heavenly inheritance evidenced by speaking in tongues.” | 31-31 | no | 49 | 1 |
| 55 |  | The above suggestion should be sent to International Assembly for study and approval. | 31-31 | yes | 93 | 0 |
| 56 |  | In principle, the church does not encourage the engagement of special programs on special holidays. Should there be a need to hold such special events, care should be taken to observe the following few principles: | 31-31 | no | 68 | 1 |
| 57 |  | Attitude toward birthdays: One should have a heart of thanksgiving and remember the grace of the Lord on his/her birthdays. The church does not encourage members to hold birthday celebrations either for themselves or for others in the church premise, or in open public (Jn 5:44; 1 Cor 10:31; Mt 14:6~12). | 31-31 | no | 52 | 1 |
| 58 |  | In the next revision of the Member’s Guide, resolutions A and B will be incorporated into the 4th article of chapter 12, and the 5th article of chapter 13 will be revised according to resolution C. | 31-31 | yes | 115 | 0 |
| 59 |  | The permissibility of a truth-seeker joining the church choir and/or participating in a formal choir presentation during evangelical services. (Unresolved Issue from previous TRC meeting.) | 32-32 | yes | 128 | 0 |
| 60 |  | Study the differences between the IA and the USGA English versions of the Basic Beliefs, and suggest to the IA to adopt the version closest to the meanings of the original Chinese text, for worldwide use. (24th NCC proposal) | 32-33 | yes | 558 | 0 |
| 61 |  | Age requirement of sixty years for a widow to become a deaconess. (Local church By- laws, Chapter 2, Article 25, Section 2b) (24th NCC) | 33-34 | yes | 57 | 0 |
| 62 |  | Can the kind of water baptism be considered biblically correct, efficacious in cleansing sins, and acceptable to the Lord, when an ordained minister, without receiving the Holy Spirit, administered the baptism? | 34-34 | yes | 143 | 0 |
| 63 |  | Romans 8:9 states that, "if anyone does not have the Spirit of Christ, he does not belong to Christ." Therefore, if a person has been baptized but has not received the Holy Spirit, is this member considered as belonging to Christ? | 34-34 | yes | 132 | 0 |
| 64 |  | If a church has not experienced the downpour of the Holy Spirit for more than 20 years, and no one in that church has ever received the Holy Spirit, can this church be considered the body of Christ, belonging to the Lord Jesus Christ? | 34-34 | yes | 60 | 0 |
| 65 |  | Matthew 7:21-23 states that many may prophesy or cast out demons in the Lord’s name, yet the Lord will say to them, "I never knew you. Away from me, you evildoers.” But Matthew 12:26 says: "If Satan drives out Satan, he is divided against himself. How then can his kingdom stand?” How do you explain? | 35-35 | yes | 207 | 0 |
| 66 |  | Reevaluate the voting procedures. Since the church is the household of God, its affairs should be managed according to the guidance of the Holy Spirit, not according to man’s will. In particular to those undecided voters, oftentimes they abstain from voting because they are unclear about God’s will. Therefore, in carrying out the voting proceedings, the undecided votes should not be ignored. If the undecided votes are | 35-36 | yes | 327 | 0 |
| 67 |  | Clarify the functions of the USGA TRC and the IA TRC. When a local church voices contrasting views to a resolution made by the USGA TRC, should the issue be resurrected for further discussion? For example, the Singapore church members held a different view against the first decision made by USGA TRC in 1998 regarding a divorce issue on the grounds of non-consummation of marriage. If one of the parties | 36-36 | yes | 278 | 0 |
| 68 |  | According to I John 3:9 and 5:18, any one born of God does not continue to sin; he cannot go on sinning. Nevertheless, some ministers do continue sinning. Aren't they born of God before they are ordained as ministers? What does "born of God" really mean? (C.K. Hsieh) | 37-37 | yes | 192 | 0 |
| 69 |  | Please distinguish the difference between "spirit" and "soul". According to my previous studies, "Man's spirit returns to God who gave it." (Ecc 12:7) Man's spirit will not be judged but his soul. Only man's soul needs to be saved. Is this conclusion correct? (C.K. Hsieh) | 37-37 | yes | 86 | 0 |
| 70 |  | What is the stance of our church regarding legal weddings or marriages officiated by a justice of the peace? Is there a purpose in conducting a church wedding for those members who have married before the justice of the peace and are already living together? Is it proper for our church to do so? (Luke Loh) | 37-38 | yes | 90 | 0 |
| 71 |  | Is the ordination of a deaconess biblically derived? Through the Internet, our Church has received several valid reasoning in disagreement of this practice. Please allow the issue to be reconsidered and restudied. (L. Loh) | 38-38 | yes | 174 | 0 |
| 72 |  | Does the wife of a deacon have any formal post or duty in the Church? If so, when her husband is nominated to be ordained as a minister, should her qualifications in spirituality be considered as well? (L. Loh) | 38-38 | yes | 197 | 0 |
| 73 |  | Pacifica Church’s Proposal: “Do away with the tradition of using “pastors,” “deacons,” and “elders” as title when greeting ministers in church. Instead, educate our members to address one another as simply brothers and sisters regardless of their ministerial function. In the Scriptures, we do not see believers of the early church use “apostles,” “pastors,” “prophets,” “evangelists,” “deacons,” and “elders” as proper nouns.” (Please refers to the | 38-39 | yes | 149 | 0 |
| 74 |  | Based on the Biblical teachings, determine whether the following actions in a service are proper. Examples of those actions are: clapping hands after a choir presentation, taking picture, and any other actions which could disturb a service (K.M. Huang) | 39-39 | yes | 51 | 0 |
| 75 |  | In the Apostolic Church era, when the church council with seven members were elected they had prayed and Apostles laid hands on them. (Acts 6:1-6). In our church, after we elect the church council we don't lay hands on them. Is this against the teaching of the bible? In our church when we ordain a lay minister or approve a member to be a full-time minister we do lay hands on them. Don't we think the church council members are just as important as a | 39-39 | yes | 169 | 0 |
| 76 |  | In the year 2000 IA EXCO meeting, many of the full-time ministers said that the person performing the water baptism is sent by the church. Therefore, as long as the church sending the baptizer has Holy Spirit, the person commissioned to perform the water baptism does not have to have Holy Spirit. Is this correct? If it is, then the Basic Beliefs in the current Bylaws need to be revised. (James Wu) | 39-39 | yes | 98 | 0 |
| 77 |  | What are the standpoints and spirit for evaluating and rewarding church workers? | 40-40 | yes | 63 | 0 |
| 78 |  | Please study how to pronounce the holy name of Jesus. It should be pronounced as “IESU” not “Jesus”. Otherwise, we are using God’s name in vain. (San Jose Church) | 40-40 | yes | 68 | 0 |
| 79 |  | What is “mortal sins”? According to the past, when members have committed adultery and/or have worshiped idols, we ex-communicated them. Should this be re-studied? (Elder Hsieh) | 40-40 | yes | 91 | 0 |
| 80 |  | Please distinguish the difference between "spirit" and "soul". According to my previous studies, "Man's spirit returns to God who gave it." (Ecc 12:7) Man's spirit will not be judged but his soul. Only man's soul needs to be saved. Is this conclusion correct? (C.K. Hsieh) | 41-41 | yes | 86 | 0 |
| 81 |  | What are the duties of elders and deacons in a local church? (TRC, Unresolved Issue from Previous TRC Meeting) | 41-42 | yes | 262 | 0 |
| 82 |  | Please study how to pronounce the holy name of Jesus. It should be pronounced as “IESU” not “Jesus”. Otherwise, we are using God’s name in vain. (San Jose Church, Unresolved Issue from Previous TRC Meeting) | 42-42 | yes | 249 | 0 |
| 83 |  | What is “mortal sins”? According to the past, when members have committed adultery and/or have worshiped idols, we ex-communicated them. Should this be re-studied? (C.K. Hsieh, Unresolved Issue from Previous TRC Meeting) | 42-42 | yes | 44 | 0 |
| 84 |  | To examine the current practice of having full-time ministers serve in administrative roles is appropriate. (The 26th NCC Proposal O-7 Resolution) | 42-43 | yes | 446 | 0 |
| 85 |  | Based on the Biblical teachings, determine whether the following actions in a service are proper. Examples of those actions are: clapping hands after a choir presentation, taking picture, and any other actions which could disturb a service (K.M. Huang, Unresolved Issue from Previous TRC Meeting) | 43-44 | yes | 329 | 0 |
| 86 |  | Who should prepare the grape juice and bread for the Holy Communion? Are the sacred workers of the local churches (i.e.: church council members) qualified to do the preparation of the Holy Communion? | 44-44 | yes | 61 | 0 |
| 87 |  | Please provide a more clearer and unified stance on the topic of tongues. (Richard Solgot) | 44-44 | yes | 27 | 0 |
| 88 |  | In the 5th article of the Ten Basic Beliefs of TJC, current version stated: Believe that receiving the Holy Spirit is the guarantee of the heavenly inheritance. And speaking in tongues is the evidence of receiving the Holy Spirit. Proposed version: Believe that the Holy Spirit is the guarantee of the heavenly inheritance, and speaking in tongues is the required evidence of receiving the Spirit. For those who received the | 44-45 | yes | 112 | 0 |
| 89 |  | Please study the issue of whether women are allowed to preach. (James Wu) | 45-45 | yes | 30 | 0 |
| 90 |  | How should ministers show concern toward weddings of members who are marrying non- members? Please clarify the meanings of “blessing” and “officiating the matrimony” | 45-45 | yes | 41 | 0 |
| 91 |  | Can USGA hire none True Jesus Church’s members to be its full-time staff? (USGA Standing Committee) | 45-45 | yes | 129 | 0 |
| 92 |  | Review of the Ten Basic Beliefs of TJC compiled by Deacon John Lin, which is a revised version based on the UKGA's and Sabah GA's. | 45-46 | yes | 475 | 0 |
| 93 |  | Please distinguish the difference between "spirit" and "soul". According to my previous studies, "Man's spirit returns to God who gave it." (Eccl 12:7) Man's spirit will not be judged but his soul. Only man's soul needs to be saved. Is this conclusion correct? (C.K. Hsieh, Unresolved Issue from Previous TRC Meeting) | 47-47 | yes | 63 | 0 |
| 94 |  | What is “mortal sins”? According to the past, when members have committed adultery and/or have worshiped idols, we ex-communicated them. Should this be re-studied? (C.K. Hsieh, Unresolved Issue from Previous TRC Meeting) | 47-48 | yes | 249 | 0 |
| 95 |  | Please provide a more clearer and unified stance on the topic of tongues. Many of my discussions via the Internet have revealed that there are many people who are confused as to the difference between prayer in tongues and speaking/prophesying in tongues. I was merely suggesting that in our future publications that we avoid the term "speaking in tongues" and instead try to focus more on "prayer in tongues". It was Pr. Liang who suggested that the TRC provide a more clearer and unified stance on the topic of tongues. I | 48-48 | yes | 155 | 0 |
| 96 |  | In the 5th article of the Ten Basic Beliefs of TJC, current version stated: Believe that receiving the Holy Spirit is the guarantee of the heavenly inheritance. And speaking in tongues is the evidence of receiving the Holy Spirit. Proposed version: Believe that the Holy Spirit is the guarantee of the heavenly inheritance, and speaking in tongues is the required evidence of receiving the Spirit. For those who received the Spirit should submit themselves to the Spirit, do the will of God and bear the fruit of the | 49-50 | yes | 390 | 0 |
| 97 |  | In a church wedding, the bride and the bridegroom are entering a marriage vow between themselves in the presence of God and the congregation (Mal 2:14). But a marriage between a member and a non-member is not in accordance with the will of God (1 Cor 7:39; 2 Cor 6:14). Therefore, it is inappropriate for our minister to solemnize the wedding and pronounce the man and woman as husband and wife. For this reason: | 50-51 | yes | 513 | 0 |
| 98 |  | Please study whether it is biblical to celebrate Thanksgiving. (TJC in Canada) | 51-52 | yes | 137 | 0 |
| 99 |  | Please study whether the church needs to emphasize the importance of prayer in understanding and to require using prayer in understanding in all kinds of services for the edification of the participants. (The 27th NCC Proposal, M-2. For more details, please refer to the original proposal.) | 52-52 | yes | 127 | 0 |
| 100 |  | Please study whether it is mandatory to conduct the Holy Communion once a month based on the Scriptures.（The 27th NCC Proposal, M-6. Please refer to the original proposal.） | 52-53 | yes | 321 | 0 |
| 101 |  | Please discuss the procedure for worship services. For example, whether the congregations should stand or kneel when singing the concluding chorus, or how to maintain godliness during service. (GA Proposal) | 53-53 | yes | 87 | 0 |
| 102 |  | The practice of avoiding the term “Jehovah” among the Churches in the USA has become a dilemma for some local churches because it is not consistently practiced by the other general assemblies. Please discuss this matter and provide a solution. (Council of Northern California District) Note: In the year 2003, the Truth Research Committee of the International Assembly finds that using the terminology “Jehovah” does not constitute blasphemy against God’s name. The Committee also | 53-54 | yes | 138 | 0 |
| 103 |  | Please discuss whether to compile and publish all the past findings of the Truth Research Committee. (A suggestion from the attendees of Northern California Church Council Member Workshop, Proposed by Jonathan Chou) | 54-54 | yes | 35 | 0 |
| 104 |  | Please distinguish the difference between "spirit" and "soul". According to my previous studies, "Man's spirit returns to God who gave it." (Eccl 12:7) Man's spirit will not be judged but his soul. Only man's soul needs to be saved. Is this conclusion correct? (C.K. Hsieh, Unresolved Issue from Previous TRC Meeting) | 55-55 | yes | 110 | 0 |
| 105 |  | The GA coordinates with the International Assembly and jointly announces to all churches details of their deliberations on the issue of using “Ye-he-hua” as the name of God. (Cerritos Church's proposal, forwarded from the USGA) | 55-55 | yes | 49 | 0 |
| 106 |  | The Truth Research Committee studies the efficacy of water baptism(s) performed by a minister during the time when he committed serious sins. An effective water baptism should be witnessed by the Holy Spirit. It remains questionable as to whether the Holy Spirit is present during the water baptism he performs while he was committing the alleged sins. (Cerritos Church's proposal, forwarded from the USGA) | 55-56 | yes | 212 | 0 |
| 107 |  | Is it biblical to take from members’ offerings to set up interest-free loans to assist members in emergency (this does not refer to special charitable funds)? Please give scriptural support. (Luke Loh) | 56-56 | yes | 154 | 0 |
| 108 |  | Is it true that premarital sexual behavior makes a couple husband and wife? Please reconsider the resolution of the Truth Research Committee meeting on Nov 26, 1997, item III A.2 regarding whether premarital sexual behavior makes a couple husband and wife (1Cor 6:16). (Luke Loh) | 56-56 | yes | 93 | 0 |
| 109 |  | The resolution of the 2003 Truth Research Committee meeting, item 6-2, contains statements such as “must keep their holiness before their wedding day” and “if their holiness has been brought to question…” How is “holiness” defined? Different local churches may handle matters differently because of various personal interpretations. For example, some may consider holding hands with a member of the opposite sex “unholy”, and some consider being unholy to mean | 56-57 | yes | 162 | 0 |
| 110 |  | Please study the Scriptures to determine whether wedding vows spoken during wedding ceremonies constitute “swearing”. (USGA Standing Committee) | 57-57 | yes | 26 | 0 |
| 111 |  | Please study the doctrine of “predestination.” According to Elder Ezra Hsieh’s view in his book, “The Doctrine of Predestination,” a person’s salvation is predetermined by God. But the Scripture records that “God is not willing that any should perish but that all should come to repentance” (2 Pet 3:9b); and that God “desires all men to be saved and to come to the knowledge of the truth” (1Tim 2:4). If God had indeed predetermined some people to perish, | 57-57 | yes | 243 | 0 |
| 112 |  | Please revisit item 2 of the previous meeting resolutions, concerning sins leading to death. | 57-57 | yes | 31 | 0 |
| 113 |  | Please revisit item 5 of the previous meeting resolutions, concerning whether women may deliver sermons. Suggestion: remove inappropriate Scriptural references such as 1Cor 11:4; 1Pet 3:10. (C.K. Hsieh) | 57-57 | yes | 51 | 0 |
| 114 |  | Please revisit item 8 of the previous meeting resolutions, concerning the importance of prayer in understanding. | 58-58 | yes | 28 | 0 |
| 115 |  | Please study whether members who have been excommunicated can be addressed as “brother” or “sister.” (Cerritos Church) | 58-58 | yes | 102 | 0 |
| 116 |  | This is in regards to the issues of “Church Administrative Organization” and “Methods of Ordaining Elders and Deacons” which the IA has requested the Truth Research Committees of individual countries to study. The 5th Meeting of 8th Truth Research Committee resolves: In order to dispel disputes in the future, it is necessary to unify the True Jesus Church’s administrative organization as well as the | 58-58 | yes | 160 | 0 |
| 117 |  | Wedding vows are not “swearing” and must not contain elements of swearing. In order to avoid misunderstanding, preferably, use “wedding promises” on wedding programs instead of “wedding vows.” | 61-61 | no | 29 | 1 |
| 118 |  | When “wedding promises” is used, the following procedures are prescribed for adoption: a. While the bride and groom are standing, the minister enunciates the wedding promises to each of them. Form # 1 Minister addresses Groom: | 61-63 | no | 455 | 1 |
| 119 |  | When “wedding promises” is not used, the minister performs the ring ceremony and the pronouncement ceremony. In the pronouncement ceremony, the minister asks the bride and groom to join their right hands. While holding their hands with his right hand from the top, the minister pronounces: Form # 1 | 63-67 | yes | 1347 | 1 |
| 120 |  | If a person is in a coma and the doctor defines that he is brain dead or in a vegetative state, can the person’s family agree to have the patient’s life supporting equipment removed? (Houston Church) | 68-68 | yes | 164 | 0 |
| 121 |  | Please study the Scriptures to determine whether or not it is prohibited to place a coffin and corpse in chapel during a memorial service. (K.M. Huang) | 68-69 | yes | 166 | 0 |
| 122 |  | Please study whether (a) current full time ministers should be ordained as elders and (b) there is a necessity of ordaining all GA Standing Committee members to be elders. (Sacramento House of Prayer/A proposal of the 30the NCC) | 69-69 | yes | 128 | 0 |
| 123 |  | Please further clarify the resolution pertaining to “whether or not TJC can conduct ‘Yard/Garage Sales’ at its church premises for evangelical outreach purpose.” (Dallas Church). [Note: Reference 2005 TRC minutes, Issue No: 1] | 69-70 | yes | 116 | 0 |
| 124 |  | Review the proposed resolution by Elder Lin whether or not wedding vows are swearing. | 70-70 | yes | 57 | 0 |
| 125 |  | Please study the amended Rules and Regulations of the US TRC. | 70-70 | yes | 33 | 0 |
| 126 |  | TRC to study the proper methods of offering tithes that would not violet the principles of the Bible. Tithing should be reasonable and easy to calculate so that the members would be giving, not reluctantly, but from a willing heart. (Luke Loh) | 70-70 | yes | 155 | 0 |
| 127 |  | Please clarify the resolution pertaining to TRC Issue No. 4 of 2004 whether funds for relief should be disbursed from the church general fund or special relief fund. (Luke Loh) | 70-71 | yes | 94 | 0 |
| 128 |  | Study the duties and the offices of elders, deacons, and preachers as proposed by IA. | 71-71 | yes | 28 | 0 |
| 129 |  | We know that the Church is taking the stand of encouraging members, who have committed fornication, to marry each other and should not marry a third party. But what is the Church’s stand in regard to members who have committed oral sex? (Queens Church) | 71-71 | yes | 121 | 0 |
| 130 |  | Please revise the current 10 articles of faith for the True Jesus Church to reflect a more complete representation of the truth of the gospel. (Dallas Church) | 72-72 | yes | 111 | 0 |
| 131 |  | Please study the Scriptures to determine whether or not church can divide full time ministers into stationary pastor and traveling evangelist. (32nd NCC, 2007) | 72-73 | yes | 200 | 0 |
| 132 |  | Please study the Scriptures to determine whether or not church can pay tribute to our church’s elderly members in the chapel. If this event falls on the Chinese New Year, can we give them each a red envelop (money envelop) as a gift? (Baldwin Park Church) | 73-73 | yes | 155 | 0 |
| 133 |  | Please study whether or not it is appropriate to perform classical music at chapel since the pieces played was not religious Music? (Garden Grove Church) | 73-73 | yes | 86 | 0 |
| 134 |  | Can we use Dove symbol as our TJC logo? Is it violated the ten commandment? (Houston Church) | 73-73 | yes | 47 | 0 |
| 135 |  | When a believer has committed a serious sin but deeply repented of his sin and later received the Holy Spirit, could he be allowed to participate in holy works? And what kinds of holy work is he permitted to participate? (2008 Minister Workshop) | 74-74 | yes | 108 | 0 |
| 136 |  | What kinds of holy work can a believer undertake before receiving the Holy Spirit? (2008 Minister Workshop) | 74-74 | yes | 157 | 0 |
| 137 |  | Please study for biblical soundness of the revised Chapter 3 of the Religious Education Teachers Manual (USGA) and formulate principles for implementation. (2010 USGA Council) | 75-75 | yes | 73 | 0 |
| 138 |  | Request that IA TRC to study again the computation of Sabbath time. (East Bay House of Prayer) | 75-75 | yes | 48 | 0 |
| 139 |  | Request to recognize the evolution of the English name “Jesus” over the period of four hundred years. (East Bay House of Prayer) | 75-75 | yes | 89 | 0 |
| 140 |  | Establish biblical guidelines regarding how to handle church member(s) who committed sexual misconduct, such as, fornication or adultery, and later asserted that they have repented and been forgiven. Are these members qualified to serve as RE teachers, church council members or speak on pulpit to guide the congregation? | 76-76 | yes | 91 | 0 |
| 141 |  | Replace the term “holy work” with the term “service” to describe doing the works of the church. (Elizabeth Church) | 76-76 | yes | 135 | 0 |
| 142 |  | Please make corrections to the historical portions in “The Essential Doctrines” as well as “Q & A on Biblical Truths” on how Sabbath Day was changed [from Saturday to Sunday]. (Cerrito Church) | 77-79 | yes | 1162 | 1 |
| 143 |  | Is it in line with the teachings of the Bible to follow family traditions such as setting up a Christmas tree during the Christmas holiday and eating moon cakes or zhongzi (sticky rice wrapped in leaves) (such practices are generally viewed as associated with myths or other religions)? Please share Biblical teachings that pertain to the above two scenarios (Elizabeth Church). | 80-80 | yes | 257 | 0 |
| 144 |  | When a church member marries his/her yet-to-believe fiancée/fiancé, the church shall offer to send a Preacher or minister to preside over their matrimony service and bless the newly-wedded couple. (Irvine Church) | 81-81 | yes | 204 | 0 |
| 145 |  | 1. Length of Creation Week | 82-82 | no | 97 | 1 |
| 146 |  | Committee Attendees: Chun-Hung Chou, Gien-Hung Chen, Enoch Hou, Jason Hu, Steve Hwang, | 83-83 | yes | 166 | 0 |
| 147 |  | 1. The churches in the US consist of members of various ethnic groups. For the unity of the | 84-84 | no | 130 | 1 |
| 148 | Proposal #1 | If a divorced member, who was the innocent party in their previous marriage, can remarry in the chapel or not. | 85-85 | yes | 91 | 0 |
| 149 | Proposal #2 | Biblical view of tattoo | 85-85 | yes | 84 | 0 |
| 150 | Proposal #3 | Can Holy communion be prepared in previous night? | 85-86 | yes | 69 | 0 |
| 151 | Proposal #1 | Please clarify whether the following two statements conflict with the content of the Bible according to the basic principles of the Bible: (1) People can be forgiven by God under circumstance of unknowing it; (2) Man can be forgiven only through repentance towards God, but one must forgive others unconditionally and no repentance is required. | 87-87 | yes | 194 | 0 |
| 152 |  | Does the age of a believer who committed Cybersex affect the church's handling principles? If a minor makes a mistake, will they receive more lenient treatment than an adult, and can they still serve in leadership roles, such as sermon speaking, interpretation, piano accompaniment, or hymnal worship, and potentially receive marriage introductions and get married in the church after repentance? | 88-89 | yes | 701 | 0 |

## Sample Units

### TR001

- Title: Review the draft of “Believer’s Guide to Daily Living”
- Meeting: MINUTES OF THE FIRST TRUTH RESEARCH CONFERENCE
- Date: 4th - 6th July, 1988
- Pages: 7-7
- Chunks: 1

PROPOSAL TR001: Review the draft of “Believer’s Guide to Daily Living”
PROPOSER: 12th NCC/ Elizabeth Church
RESOLUTION: Refer to revised version (attached)

### TR002

- Title: The history of the True Jesus Church as was presented to the Honolulu Church by Dn. Shea. In the history it was said that the Holy Spirit first poured down to California Azuza Church and then went to Mainland China. Bible says Holy Spirit comes from East to West, NOT West to East. (References: Is. 43:5, 49:12; Ezek. 43:2, 47:1; Mt. 24:27)
- Meeting: MINUTES OF THE FIRST TRUTH RESEARCH CONFERENCE
- Date: 4th - 6th July, 1988
- Pages: 7-8
- Chunks: 1

PROPOSAL TR002: The history of the True Jesus Church as was presented to the
Honolulu Church by Dn. Shea. In the history it was said that the Holy Spirit first
poured down to California Azuza Church and then went to Mainland China. Bible says
Holy Spirit comes from East to West, NOT West to East. (References: Is. 43:5, 49:12;
Ezek. 43:2, 47:1; Mt. 24:27)
PROPOSER: Honolulu Church
RESOLUTION:
A. It shall come to pass in the last days that God will pour out of His Spirit on all
flesh (Joel 2:28-31, Acts 2:17-21).
B. The occurrence of the Pentecostal Movement in the United States at the beginning
...

### TR003

- Title: The term ‘pastor’ is not appropriate when addressing a full-time minister in the True Jesus Church, U.S.A.
- Meeting: MINUTES OF THE FIRST TRUTH RESEARCH CONFERENCE
- Date: 4th - 6th July, 1988
- Pages: 8-8
- Chunks: 1

PROPOSAL TR003: The term ‘pastor’ is not appropriate when addressing a full-time
minister in the True Jesus Church, U.S.A.
PROPOSER: Elizabeth Church
RESOLUTION:
To address a full-time minister as:
‘Preacher’: 0 vote
‘Minister’: 2 votes
‘Pastor’: 5 votes (carried)
According to the number of votes counted, a full-time minister is still to be addressed as
‘Pastor’ based on the resolution of N.C.C. held three years ago.

### TR004

- Title: If a member has legally divorced his/her excommunicated spouse due to adultery or non-member spouse due to adultery but living with the same spouse later on, how is the church going to handle this matter?
- Meeting: MINUTES OF THE FIRST TRUTH RESEARCH CONFERENCE
- Date: 4th - 6th July, 1988
- Pages: 8-9
- Chunks: 1

PROPOSAL TR004: If a member has legally divorced his/her excommunicated spouse due
to adultery or non-member spouse due to adultery but living with the same spouse later
on, how is the church going to handle this matter?
PROPOSER: Elizabeth Church
RESOLUTION:
Such kind of deeds does not glorify God. The church is to warn those involved and to
make clear to the members that it should not be taken as a common practice (Deut 4:3,
4).
NOTE: The Truth Research Committee’s opinions to marriage:
1. “Therefore what God has joined together, let no man separate (Mk.
10:7-9).
2. Unless a spouse commits a
...

### TR005

- Title: Can the marriage ceremony between a Church Member and a non- TJC Christian be held in the chapel of the True Jesus Church.
- Meeting: MINUTES OF THE FIRST TRUTH RESEARCH CONFERENCE
- Date: 4th - 6th July, 1988
- Pages: 9-9
- Chunks: 1

PROPOSAL TR005: Can the marriage ceremony between a Church Member and a non-
TJC Christian be held in the chapel of the True Jesus Church.
PROPOSER: Northern California
RESOLUTION:
To vote for the proposal:
1. Favor: 0 votes
2. Disfavor: 5 votes (carried)
3. Abstain: 2 votes
Reasons of disfavor:
1. In God’s view, Christians of other denominations are still Gentiles. The Bible
indicates, “Do not marry Gentiles” (I Cor. 7:39; II Cor. 6:14-18; Neh. 13:23-27).
2. During the wedding ceremony, due to the limitations of time and the content of the
sermon, it would be inappropriate to preach gospel du
...

### TR006

- Title: Is the matrimonial ceremony allowed to be held in the church for the female member who intends to remarry after divorcing her excommunicated spouse due to adultery or non-member spouse due to adultery? (Elizabeth). A determination be made pertaining to the permissibility of matrimonial services for those church members who are either divorced or remarried in our church chapel.
- Meeting: MINUTES OF THE FIRST TRUTH RESEARCH CONFERENCE
- Date: 4th - 6th July, 1988
- Pages: 9-9
- Chunks: 1

PROPOSAL TR006: Is the matrimonial ceremony allowed to be held in the church for the
female member who intends to remarry after divorcing her excommunicated spouse due
to adultery or non-member spouse due to adultery? (Elizabeth).
A determination be made pertaining to the permissibility of matrimonial services for
those church members who are either divorced or remarried in our church chapel.
(General Assembly)
PROPOSERS: Elizabeth Church, General Assembly
RESOLUTION:
1. To not encourage divorce and to avoid negative influences on the believers, such
wedding ceremonies are considered improper
...

### TR008

- Title: Systemize the contents of “The Five Essential Doctrines” of our church.
- Meeting: MINUTES OF THE FIRST TRUTH RESEARCH CONFERENCE
- Date: 4th - 6th July, 1988
- Pages: 9-10
- Chunks: 1

PROPOSAL TR008: Systemize the contents of “The Five Essential Doctrines” of our
church.
PROPOSER: Elizabeth Church
RESOLUTION:
The purpose of this proposal is to collect criticisms and opinions which are relevant to
systemize the contents of “The Five Essential Doctrines”. Because Elder Wu’s article
will be published personally instead of by the church organization, the following
suggestions are made by the committee:
1. All TRC members are recommended to read Elder Wu’s article. Any written
criticisms or suggestions are to be addressed directly to Elder Wu.
2. Elder Wu is recommended to submi
...

### TR007

- Title: Study and discern the Holy Spirit and speaking in tongues in different denominations.
- Meeting: MINUTES OF THE SECOND TRUTH RESEARCH CONFERENCE
- Date: 12th – 14th January 1990
- Pages: 11-12
- Chunks: 1

PROPOSAL TR007: Study and discern the Holy Spirit and speaking in tongues in different
denominations.
PROPOSER: ELIZABETH CHURCH
Resolution:
A. Related background and issues:
I. The Holy Spirit in the Old Testament: the sole purpose of Holy Spirit in the Old
Testament was to move and inspire servants to perform His will. He was not indwe1ling
as in New Testament times because salvation was yet to be fulfilled.
II. The experience on the Day of Pentecost: The believers on the Day of Pentecost spoke in
unknown tongues, not in any worldly language. The devout Jews nearby heard them
speaking in the
...

### TR009

- Title: Study the organization and offices of the early church and our present day church.
- Meeting: MINUTES OF THE SECOND TRUTH RESEARCH CONFERENCE
- Date: 12th – 14th January 1990
- Pages: 12-12
- Chunks: 1

PROPOSAL TR009: Study the organization and offices of the early church and our present
day church.
PROPOSER: ELIZABETH CHURCH
Resolution:
The purpose of the church is to evange1ize and to pastor the members. All church organizations
should be based on this purpose and all works should be distributed among those who are gifted.

### TR010

- Title: (A) The permissibility of a Deaconess to perform the Holy Communion, the Water Baptism, or laying of hands. (B) The permissibility of a minister who has not received the Holy Spirit to perform Holy Sacraments
- Meeting: MINUTES OF THE SECOND TRUTH RESEARCH CONFERENCE
- Date: 12th – 14th January 1990
- Pages: 13-13
- Chunks: 1

PROPOSAL TR010:
(A) The permissibility of a Deaconess to perform the Holy Communion, the Water Baptism, or
laying of hands.
(B) The permissibility of a minister who has not received the Holy Spirit to perform Holy
Sacraments
PROPOSER: GENERAL ASSEMBLY, USA
Resolution:
(A) This issue was previously addressed in a resolution from the IA Truth Research Committee.
The second part of the IA resolution was given on1y as a suggestion. If there is no male
minister present, a Deaconess can perform water Baptism or other holy sacraments. Generally
speaking, we need to follow the order of Christ being th
...

