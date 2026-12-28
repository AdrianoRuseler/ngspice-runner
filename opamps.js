// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with Moodle.  If not, see <http://www.gnu.org/licenses/>.

/**
 * Models of real op-amps from their manufacturers, for the op-amp of the board, of the 555 timer and of PWM controllers.
 *
 * The texts in this file are not part of the plugin's own code: each belongs to the manufacturer that its first lines name, and
 * these lines have the terms. LM324, LM358, TL072 and TL082 are unchanged. OPA171 is translated from PSpice; its text says how.
 * The 555 comes from a web forum, which its text names, after a circuit in a Fairchild data book. TL494 and SG3525A are written for
 * ngspice after models of unknown origin.
 *
 * @module     filter_ngspice/opamps
 * @copyright  2026 Adriano Ruseler
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
define([], function() {
    // The pins of a real op-amp on the board, in this order.
    const PINS = ['p', 'n', 'o', 'vp', 'vn'];

    // About: gain-bandwidth product and slew rate of the model. Order: the pins in the order of the subcircuit.
    const OPAMPS = {
        LM324: {subcircuit: 'LM324', about: '1 MHz, 0.6 V/\u00b5s', order: 'n p o vp vn', text: `
* WARNING : please consider following remarks before usage
*
* 1) All models are a tradeoff between accuracy and complexity (ie. simulation
*    time).
* 2) Macromodels are not a substitute to breadboarding, they rather confirm the
*    validity of a design approach and help to select surrounding component values.
*
* 3) A macromodel emulates the NOMINAL performance of a TYPICAL device within
*    SPECIFIED OPERATING CONDITIONS (ie. temperature, supply voltage, etc.).
*    Thus the macromodel is often not as exhaustive as the datasheet, its goal
*    is to illustrate the main parameters of the product.
*
* 4) Data issued from macromodels used outside of its specified conditions
*    (Vcc, Temperature, etc) or even worse: outside of the device operating
*    conditions (Vcc, Vicm, etc) are not reliable in any way.
*
*
** Standard Linear Ics Macromodels, 1993.
** CONNECTIONS :
* 1 INVERTING INPUT
* 2 NON-INVERTING INPUT
* 3 OUTPUT
* 4 POSITIVE POWER SUPPLY
* 5 NEGATIVE POWER SUPPLY
.SUBCKT LM324 1 2 3 4 5
***************************
.MODEL MDTH D IS=1E-8 KF=3.104131E-15 CJO=10F
* INPUT STAGE
CIP 2 5 1.000000E-12
CIN 1 5 1.000000E-12
EIP 10 5 2 5 1
EIN 16 5 1 5 1
RIP 10 11 2.600000E+01
RIN 15 16 2.600000E+01
RIS 11 15 2.003862E+02
DIP 11 12 MDTH 400E-12
DIN 15 14 MDTH 400E-12
VOFP 12 13 DC 0
VOFN 13 14 DC 0
IPOL 13 5 1.000000E-05
CPS 11 15 3.783376E-09
DINN 17 13 MDTH 400E-12
VIN 17 5 0.000000e+00
DINR 15 18 MDTH 400E-12
VIP 4 18 2.000000E+00
FCP 4 5 VOFP 3.400000E+01
FCN 5 4 VOFN 3.400000E+01
FIBP 2 5 VOFN 2.000000E-03
FIBN 5 1 VOFP 2.000000E-03
* AMPLIFYING STAGE
FIP 5 19 VOFP 3.600000E+02
FIN 5 19 VOFN 3.600000E+02
RG1 19 5 3.652997E+06
RG2 19 4 3.652997E+06
CC 19 5 6.000000E-09
DOPM 19 22 MDTH 400E-12
DONM 21 19 MDTH 400E-12
HOPM 22 28 VOUT 7.500000E+03
VIPM 28 4 1.500000E+02
HONM 21 27 VOUT 7.500000E+03
VINM 5 27 1.500000E+02
EOUT 26 23 19 5 1
VOUT 23 5 0
ROUT 26 3 20
COUT 3 5 1.000000E-12
DOP 19 25 MDTH 400E-12
VOP 4 25 2.242230E+00
DON 24 19 MDTH 400E-12
VON 24 5 7.922301E-01
.ENDS
`},
        LM358: {subcircuit: 'LM358/NS', about: '0.6 MHz, 0.5 V/\u00b5s', order: 'p n vp vn o', text: `
*//////////////////////////////////////////////////////////////////////
* (C) National Semiconductor, Inc.
* Models developed and under copyright by:
* National Semiconductor, Inc.

*/////////////////////////////////////////////////////////////////////
* Legal Notice: This material is intended for free software support.
* The file may be copied, and distributed; however, reselling the
*  material is illegal

*////////////////////////////////////////////////////////////////////
* For ordering or technical information on these models, contact:
* National Semiconductor's Customer Response Center
*                 7:00 A.M.--7:00 P.M.  U.S. Central Time
*                                (800) 272-9959
* For Applications support, contact the Internet address:
*  amps-apps@galaxy.nsc.com

*//////////////////////////////////////////////////////////
*LM358 DUAL OPERATIONAL AMPLIFIER MACRO-MODEL
*//////////////////////////////////////////////////////////
*
* connections:      non-inverting input
*                   |   inverting input
*                   |   |   positive power supply
*                   |   |   |   negative power supply
*                   |   |   |   |   output
*                   |   |   |   |   |
*                   |   |   |   |   |
.SUBCKT LM358/NS    1   2  99  50  28
*
*Features:
*Eliminates need for dual supplies
*Large DC voltage gain =             100dB
*High bandwidth =                     1MHz
*Low input offset voltage =            2mV
*Wide supply range =       +-1.5V to +-16V
*
*NOTE: Model is for single device only and simulated
*      supply current is 1/2 of total device current.
*      Output crossover distortion with dual supplies
*      is not modeled.
*
****************INPUT STAGE**************
*
IOS 2 1 5N
*^Input offset current
R1 1 3 500K
R2 3 2 500K
I1 99 4 100U
R3 5 50 517
R4 6 50 517
Q1 5 2 4 QX
Q2 6 7 4 QX
*Fp2=1.2 MHz
C4 5 6 128.27P
*
***********COMMON MODE EFFECT***********
*
I2 99 50 75U
*^Quiescent supply current
EOS 7 1 POLY(1) 16 49 2E-3 1
*Input offset voltage.^
R8 99 49 60K
R9 49 50 60K
*
*********OUTPUT VOLTAGE LIMITING********
V2 99 8 1.63
D1 9 8 DX
D2 10 9 DX
V3 10 50 .635
*
**************SECOND STAGE**************
*
EH 99 98 99 49 1
G1 98 9 POLY(1) 5 6 0 9.8772E-4 0 .3459
*Fp1=7.86 Hz
R5 98 9 101.2433MEG
C3 98 9 200P
*
***************POLE STAGE***************
*
*Fp=2 MHz
G3 98 15 9 49 1E-6
R12 98 15 1MEG
C5 98 15 7.9577E-14
*
*********COMMON-MODE ZERO STAGE*********
*
*Fpcm=10 KHz
G4 98 16 3 49 5.6234E-8
L2 98 17 15.9M
R13 17 16 1K
*
**************OUTPUT STAGE**************
*
F6 50 99 POLY(1) V6 300U 1
E1 99 23 99 15 1
R16 24 23 17.5
D5 26 24 DX
V6 26 22 .63V
R17 23 25 17.5
D6 25 27 DX
V7 22 27 .63V
V5 22 21 0.27V
D4 21 15 DX
V4 20 22 0.27V
D3 15 20 DX
L3 22 28 500P
RL3 22 28 100K
*
***************MODELS USED**************
*
.MODEL DX D(IS=1E-15)
.MODEL QX PNP(BF=1.111E3)
*
.ENDS
*$
`},
        TL072: {subcircuit: 'TL072', about: '3 MHz, 13 V/\u00b5s', order: 'p n vp vn o', text: `
* TL072 OPERATIONAL AMPLIFIER "MACROMODEL" SUBCIRCUIT
* CREATED USING PARTS RELEASE 4.01 ON 06/16/89 AT 13:08
* (REV N/A)      SUPPLY VOLTAGE: +/-15V
* CONNECTIONS:   NON-INVERTING INPUT
*                | INVERTING INPUT
*                | | POSITIVE POWER SUPPLY
*                | | | NEGATIVE POWER SUPPLY
*                | | | | OUTPUT
*                | | | | |
.SUBCKT TL072    1 2 3 4 5
*
  C1   11 12 3.498E-12
  C2    6  7 15.00E-12
  DC    5 53 DX
  DE   54  5 DX
  DLP  90 91 DX
  DLN  92 90 DX
  DP    4  3 DX
  EGND 99  0 POLY(2) (3,0) (4,0) 0 .5 .5
  FB    7 99 POLY(5) VB VC VE VLP VLN 0 4.715E6 -5E6 5E6 5E6 -5E6
  GA    6  0 11 12 282.8E-6
  GCM   0  6 10 99 8.942E-9
  ISS   3 10 DC 195.0E-6
  HLIM 90  0 VLIM 1K
  J1   11  2 10 JX
  J2   12  1 10 JX
  R2    6  9 100.0E3
  RD1   4 11 3.536E3
  RD2   4 12 3.536E3
  RO1   8  5 150
  RO2   7 99 150
  RP    3  4 2.143E3
  RSS  10 99 1.026E6
  VB    9  0 DC 0
  VC    3 53 DC 2.200
  VE   54  4 DC 2.200
  VLIM  7  8 DC 0
  VLP  91  0 DC 25
  VLN   0 92 DC 25
.MODEL DX D(IS=800.0E-18)
.MODEL JX PJF(IS=15.00E-12 BETA=270.1E-6 VTO=-1)
.ENDS
`},
        TL082: {subcircuit: 'TL082', about: '3 MHz, 13 V/\u00b5s', order: 'p n vp vn o', text: `
* TL082 operational amplifier "macromodel" subcircuit
* created using Parts release 4.01 on 08/08/91 at 13:08
* (REV N/A)
* connections:   non-inverting input
*                | inverting input
*                | | positive power supply
*                | | | negative power supply
*                | | | | output
*                | | | | |
.subckt TL082  1 2 3 4 5
*
  c1   11 12 3.498E-12
  c2    6  7 15.00E-12
  dc    5 53 dx
  de   54  5 dx
  dlp  90 91 dx
  dln  92 90 dx
  dp    4  3 dx
  egnd 99  0 poly(2) (3,0) (4,0) 0 .5 .5
  fb    7 99 poly(5) vb vc ve vlp vln 0 4.715E6 -5E6 5E6 5E6 -5E6
  ga    6  0 11 12 282.8E-6
  gcm   0  6 10 99 8.942E-9
  iss   3 10 dc 195.0E-6
  hlim 90  0 vlim 1K
  j1   11  2 10 jx
  j2   12  1 10 jx
  r2    6  9 100.0E3
  rd1   4 11 3.536E3
  rd2   4 12 3.536E3
  ro1   8  5 150
  ro2   7 99 150
  rp    3  4 2.143E3
  rss  10 99 1.026E6
  vb    9  0 dc 0
  vc    3 53 dc 2.200
  ve   54  4 dc 2.200
  vlim  7  8 dc 0
  vlp  91  0 dc 25
  vln   0 92 dc 25
.model dx D(Is=800.0E-18)
.model jx PJF(Is=15.00E-12 Beta=270.1E-6 Vto=-1)
.ends


`},
        OPA171: {subcircuit: 'OPA171', about: '3 MHz, 1.5 V/\u00b5s', order: 'p n vp vn o', text: `
* OPA171 - Rev. B
* Created by Ian Williams; January 17, 2017
* Created with Green-Williams-Lis Op Amp Macro-model Architecture
* Copyright 2017 by Texas Instruments Corporation
* CHANGED for ngspice in filter_ngspice, 2026: VSWITCH is pswitch, IF/LIMIT/PWR are written for ngspice, the noiseless
* resistors have noisy=0, and OR_SW (overload recovery) has Von=100m Ron=0.1 instead of Von=1m Ron=10m.
******************************************************
* MACRO-MODEL SIMULATED PARAMETERS:
******************************************************
* OPEN-LOOP GAIN AND PHASE VS. FREQUENCY  WITH RL, CL EFFECTS (Aol)
* UNITY GAIN BANDWIDTH (GBW)
* INPUT COMMON-MODE REJECTION RATIO VS. FREQUENCY (CMRR)
* POWER SUPPLY REJECTION RATIO VS. FREQUENCY (PSRR)
* DIFFERENTIAL INPUT IMPEDANCE (Zid)
* COMMON-MODE INPUT IMPEDANCE (Zic)
* OPEN-LOOP OUTPUT IMPEDANCE VS. FREQUENCY (Zo)
* OUTPUT CURRENT THROUGH THE SUPPLY (Iout)
* INPUT VOLTAGE NOISE DENSITY VS. FREQUENCY (en)
* INPUT CURRENT NOISE DENSITY VS. FREQUENCY (in)
* OUTPUT VOLTAGE SWING vs. OUTPUT CURRENT (Vo)
* SHORT-CIRCUIT OUTPUT CURRENT (Isc)
* QUIESCENT CURRENT (Iq)
* SETTLING TIME VS. CAPACITIVE LOAD (ts)
* SLEW RATE (SR)
* SMALL SIGNAL OVERSHOOT VS. CAPACITIVE LOAD
* LARGE SIGNAL RESPONSE
* OVERLOAD RECOVERY TIME (tor)
* INPUT BIAS CURRENT (Ib)
* INPUT OFFSET CURRENT (Ios)
* INPUT OFFSET VOLTAGE (Vos)
* INPUT COMMON-MODE VOLTAGE RANGE (Vcm)
* INPUT/OUTPUT ESD CELLS (ESDin, ESDout)
******************************************************
.subckt OPA171 IN+ IN- VCC VEE OUT
******************************************************
* MODEL DEFINITIONS:
.model BB_SW pswitch(cntl_on=700e-3 cntl_off=0 r_on=50 r_off=1e9 log=TRUE)
.model ESD_SW pswitch(cntl_on=500e-3 cntl_off=100e-3 r_on=50 r_off=1e9 log=TRUE)
.model OL_SW pswitch(cntl_on=900e-3 cntl_off=800e-3 r_on=1e-3 r_off=1e9 log=TRUE)
.model OR_SW pswitch(cntl_on=100m cntl_off=0 r_on=0.1 r_off=1e9 log=TRUE)
******************************************************
V_OS N041 en_n 214.023e-6
R1 N043 N042 1e-3 noisy=0
R2 N049 ESDn 1e-3 noisy=0
R3 N063 0 1e12 noisy=0
C1 N063 0 1
R4 VCC_B N062 1e-3 noisy=0
C2 N062 0 1e-15
C3 N064 0 1e-15
R5 N064 VEE_B 1e-3 noisy=0
G_PSR N043 N044 N005 N014 1e-3
R6 MID N047 1e9 noisy=0
VCM_MIN N048 VEE_B -0.1
R7 N048 MID 1e9 noisy=0
VCM_MAX N047 VCC_B -2
XVCM_CLAMP N044 MID N045 MID N047 N048 VCCS_EXT_LIM
R8 N045 MID 1 noisy=0
C4 VCM_CLAMP MID 1e-15
R9 N045 VCM_CLAMP 1e-3 noisy=0
V4 N061 OUT 0
R10 MID N051 1e9 noisy=0
R11 MID N052 1e9 noisy=0
XIQp VIMON MID VCC MID VCCS_LIM_IQ
XIQn MID VIMON VEE MID VCCS_LIM_IQ
R12 VCC_B N016 1e3 noisy=0
R13 N029 VEE_B 1e3 noisy=0
XCLAWp VIMON MID N016 VCC_B VCCS_LIM_CLAWp
XCLAWn MID VIMON VEE_B N029 VCCS_LIM_CLAWn
R14 VEE_CLP MID 1e3 noisy=0
R15 MID VCC_CLP 1e3 noisy=0
R16 N017 N016 1e-3 noisy=0
R17 N030 N029 1e-3 noisy=0
C5 MID N017 1e-15
C6 N030 MID 1e-15
R18 VOUT_S N052 100 noisy=0
C7 VOUT_S MID 1e-9
G2 MID VCC_CLP N017 MID 1e-3
G3 MID VEE_CLP N030 MID 1e-3
XCL_AMP N013 N039 VIMON MID N020 N027 CLAMP_AMP_LO
V_ISCp N013 MID 25
V_ISCn N039 MID -35
XOL_SENSE MID N068 OLN OLP OL_SENSE
R19 N039 MID 1e9 noisy=0
R20 N027 MID 1 noisy=0
C8 N028 MID 1e-15
R21 MID N020 1 noisy=0
R22 MID N013 1e9 noisy=0
C9 MID N021 1e-15
XCLAW_AMP VCC_CLP VEE_CLP VOUT_S MID N018 N025 CLAMP_AMP_LO
R23 VEE_CLP MID 1e9 noisy=0
R24 N025 MID 1 noisy=0
C10 N026 MID 1e-15
R25 MID N018 1 noisy=0
R26 MID VCC_CLP 1e9 noisy=0
C11 MID N019 1e-15
XCL_SRC N021 N028 CL_CLAMP MID VCCS_LIM_4
XCLAW_SRC N019 N026 CLAW_CLAMP MID VCCS_LIM_3
R27 N018 N019 1e-3 noisy=0
R28 N026 N025 1e-3 noisy=0
R29 N020 N021 1e-3 noisy=0
R30 N028 N027 1e-3 noisy=0
R31 N068 MID 1 noisy=0
R32 N068 SW_OL 100 noisy=0
C12 SW_OL MID 10e-12
R33 VIMON N051 100 noisy=0
C13 VIMON MID 1e-9
C_DIFF en_p ESDn 3e-12
C_CMn ESDn MID 3e-12
C_CMp MID en_p 3e-12
I_Q VCC VEE 475e-6
I_B N044 MID 8e-12
I_OS N049 MID 4e-12
R36 N037 MID 1 noisy=0
R37 N040 MID 1e9 noisy=0
R38 MID N023 1 noisy=0
R39 MID N015 1e9 noisy=0
XGR_AMP N015 N040 N022 MID N023 N037 CLAMP_AMP_HI
XGR_SRC N024 N038 CLAMP MID VCCS_LIM_GR
C17 MID N024 1e-15
C18 N038 MID 1e-15
V_GRn N040 MID -50
V_GRp N015 MID 50
R40 N023 N024 1e-3 noisy=0
R41 N038 N037 1e-3 noisy=0
R42 VSENSE N022 1e-3 noisy=0
C19 MID N022 1e-15
R43 MID VSENSE 1e3 noisy=0
G_CMR N041 N042 N012 MID 1e-3
G8 MID CLAW_CLAMP N050 MID 1e-3
R45 MID CLAW_CLAMP 1e3 noisy=0
G9 MID CL_CLAMP CLAW_CLAMP MID 1e-3
R46 MID CL_CLAMP 1e3 noisy=0
R47 N059 VCLP 100 noisy=0
C24 MID VCLP 100e-12
E4 N059 MID CL_CLAMP MID 1
E5 N052 MID OUT MID 1
H1 N051 MID V4 1e3
AS1 %gd(SW_OL MID) %gd(N054 N053) OL_SW
R52 MID en_p 1e9 noisy=0
R53 ESDn MID 1e9 noisy=0
R_CMR N042 N041 1e3 noisy=0
R59 N062 N063 1e6 noisy=0
R60 N063 N064 1e6 noisy=0
R_PSR N044 N043 1e3 noisy=0
G15 MID VSENSE CLAMP MID 1e-3
V_ORp N036 VCLP 3
V_ORn N031 VCLP -3
V11 N033 N032 0
V12 N034 N035 0
H2 OLN MID V11 -1
H3 OLP MID V12 1
AS2 %gd(ESDn VCC) %gd(VCC ESDn) ESD_SW
AS3 %gd(en_p VCC) %gd(VCC en_p) ESD_SW
AS4 %gd(VEE ESDn) %gd(ESDn VEE) ESD_SW
AS5 %gd(VEE en_p) %gd(en_p VEE) ESD_SW
AS6 %gd(OUT VCC) %gd(VCC OUT) ESD_SW
AS7 %gd(VEE OUT) %gd(OUT VEE) ESD_SW
E1 MID 0 N063 0 1
G16 0 VCC_B VCC 0 1
G17 0 VEE_B VEE 0 1
R88 VCC_B 0 1 noisy=0
R89 VEE_B 0 1 noisy=0
AS8 %gd(CLAMP N034) %gd(N034 CLAMP) OR_SW
AS9 %gd(N033 CLAMP) %gd(CLAMP N033) OR_SW
Xi_np en_n MID FEMT
Xi_nn ESDn MID FEMT
XVCCS_LIM_1 VCM_CLAMP N049 MID N046 VCCS_LIM_1
XVCCS_LIM_2 N046 MID MID CLAMP VCCS_LIM_2
R44 N046 MID 1e6 noisy=0
R58 CLAMP MID 1e6 noisy=0
C20 CLAMP MID 1.484e-7
AS10 %gd(ESDn en_p) %gd(en_p ESDn) BB_SW
AS11 %gd(en_p ESDn) %gd(ESDn en_p) BB_SW
R34 en_p IN+ 10e-3 noisy=0
R35 ESDn IN- 10e-3 noisy=0
R48 MID N050 1e6 noisy=0
G1 MID N050 VSENSE MID 1e-6
C14 N050 MID 7.4e-15
Rx N061 N060 1.65e4 noisy=0
Rdummy N061 MID 1.65e3 noisy=0
G_Zo MID N053 CL_CLAMP N061 172
Rdc1 N053 MID 1 noisy=0
R49 N053 N054 1e5 noisy=0
R50 N054 MID 1.266e3 noisy=0
G4 MID N057 N054 MID 80
C15 N054 N053 1.592e-6
R51 N057 MID 1 noisy=0
C16 N067 MID 1.929e-10
R54 N067 N058 10e3 noisy=0
R55 N058 N057 1.547e6 noisy=0
C23 N007 N006 1.516e-12
G_adjust1 MID N006 en_p MID 4.75e-4
Rsrc1 N006 MID 1 noisy=0
R56 N007 MID 2.104e5 noisy=0
R57 N007 N006 1e8 noisy=0
G5 MID N008 N007 MID 1
Rsrc2 N008 MID 1 noisy=0
R61 N009 N008 1e4 noisy=0
C25 N009 N008 1.516e-8
R62 N009 MID 2.104e1 noisy=0
G6 MID N012 N009 MID 4.762e2
Rsrc3 N012 MID 1 noisy=0
C26 N011 N010 3.745e-10
G_adjust2 MID N010 VEE_B MID 1.588e-1
Rsrc4 N010 MID 1 noisy=0
R63 N011 MID 6.296e2 noisy=0
R64 N011 N010 1e8 noisy=0
G7 MID N014 N011 MID 1
Rsrc5 N014 MID 1 noisy=0
C27 N003 N004 2.792e-12
G_adjust3 MID N004 VCC_B MID 3.772e-4
Rsrc6 N004 MID 1 noisy=0
R65 N003 MID 2.658e5 noisy=0
R66 N003 N004 1e8 noisy=0
G10 MID N002 N003 MID 1
Rsrc7 N002 MID 1 noisy=0
R67 N001 N002 1e4 noisy=0
C28 N001 N002 2.792e-8
R68 N001 MID 2.658e1 noisy=0
G11 MID N005 N001 MID 3.772e2
Rsrc8 N005 MID 1 noisy=0
Xe_n N065 MID VNSE
G12 MID N066 N065 N069 1
R69 N066 N069 1e6 noisy=0
R70 N066 N069 11.786e3 noisy=0
C29 N066 N069 6.75e-12
R71 N069 N070 15e3 noisy=0
C30 N070 MID 106e-12
Rpd N070 MID 1e9 noisy=0
E2 en_p en_n N066 MID 1
G13 MID N055 N058 MID 1
R72 N055 MID 1 noisy=0
R73 N056 N055 1e4 noisy=0
R74 MID N056 5 noisy=0
C21 N056 N055 3.183e-13
XVCCS_LIM_ZO N056 MID MID N060 VCCS_LIM_ZO
R76 MID N060 1 noisy=0
G14 MID N032 N031 MID 1
G18 MID N035 N036 MID 1
R77 MID N032 1 noisy=0
R78 MID N035 1 noisy=0
.ends OPA171
*
.subckt CLAMP_AMP_HI VC+ VC- VIN COM VO+ VO-
.param G=10
GVo+ COM Vo+ Value = {V(VIN,COM)>V(VC+,COM) ? ((V(VIN,COM)-V(VC+,COM))*G) : 0}
GVo- COM Vo- Value = {V(VIN,COM)<V(VC-,COM) ? ((V(VC-,COM)-V(VIN,COM))*G) : 0}
.ends CLAMP_AMP_HI
*
.subckt OL_SENSE 1   2  3  4
GSW+ 1 2 Value = {(V(3,1)>10m || V(4,1)>10m) ? 1 : 0}
.ends OL_SENSE
*
.subckt FEMT 1 2
.param FLWF=1e-3
.param NLFF=1
.param NVRF=1
.param GLFF={pwr(FLWF,0.25)*NLFF/1164}
.param RNVF={1.184*pwr(NVRF,2)}
.model DVNF D KF={pwr(FLWF,0.5)/1e11} IS=1.0e-16
I1 0 7 10e-3
I2 0 8 10e-3
D1 7 0 DVNF
D2 8 0 DVNF
E1 3 6 7 8 {GLFF}
R1 3 0 1e9
R2 3 0 1e9
R3 3 6 1e9
E2 6 4 5 0 10
R4 5 0 {RNVF}
R5 5 0 {RNVF}
R6 3 4 1e9
R7 4 0 1e9
G1 1 2 3 4 1e-6
.ends FEMT
*
.subckt VCCS_EXT_LIM VIN+ VIN- IOUT- IOUT+ VP+ VP-
.param Gain = 1
G1 IOUT+ IOUT- VALUE={min(max(Gain*V(VIN+,VIN-),V(VP-,VIN-)),V(VP+,VIN-))}
.ends VCCS_EXT_LIM
*
.subckt VCCS_LIM_1 VC+ VC- IOUT+ IOUT-
.param Gain = 1e-4
.param Ipos = .5
.param Ineg = -.5
G1 IOUT+ IOUT- VALUE={min(max(Gain*V(VC+,VC-),Ineg),Ipos)}
.ends VCCS_LIM_1
*
.subckt VCCS_LIM_2 VC+ VC- IOUT+ IOUT-
.param Gain = 3.40e-2
.param Ipos = 0.224
.param Ineg = -0.224
G1 IOUT+ IOUT- VALUE={min(max(Gain*V(VC+,VC-),Ineg),Ipos)}
.ends VCCS_LIM_2
*
.subckt VCCS_LIM_3 VC+ VC- IOUT+ IOUT-
.param Gain = 1
.param Ipos = 100e-3
.param Ineg = -100e-3
G1 IOUT+ IOUT- VALUE={min(max(Gain*V(VC+,VC-),Ineg),Ipos)}
.ends VCCS_LIM_3
*
.subckt VCCS_LIM_4 VC+ VC- IOUT+ IOUT-
.param Gain = 1
.param Ipos = 200e-3
.param Ineg = -200e-3
G1 IOUT+ IOUT- VALUE={min(max(Gain*V(VC+,VC-),Ineg),Ipos)}
.ends VCCS_LIM_4
*
.subckt VCCS_LIM_CLAWn VC+ VC- IOUT+ IOUT-
G1 IOUT+ IOUT- TABLE {abs(V(VC+,VC-))} =
+(0, 1e-5)
+(3.38, 3.1e-5)
+(3.66, 3.2e-5)
+(3.87, 7.8e-5)
+(6.67, 5.64e-4)
+(8, 8.48e-4)
+(15, 2.23e-3)
+(35, 6.3e-3)
.ends VCCS_LIM_CLAWn
*
.subckt VCCS_LIM_IQ VC+ VC- IOUT+ IOUT-
.param Gain = 1e-3
G1 IOUT+ IOUT- VALUE={V(VC+,VC-)<=0 ? 0 : Gain*V(VC+,VC-)}
.ends VCCS_LIM_IQ
*
.subckt VNSE 1 2
.param FLW=20
.param NLF=45
.param NVR=14
.param GLF={pwr(FLW,0.25)*NLF/1164}
.param RNV={1.184*pwr(NVR,2)}
.model DVN D KF={pwr(FLW,0.5)/1E11} IS=1.0E-16
I1 0 7 10E-3
I2 0 8 10E-3
D1 7 0 DVN
D2 8 0 DVN
E1 3 6 7 8 {GLF}
R1 3 0 1E9
R2 3 0 1E9
R3 3 6 1E9
E2 6 4 5 0 10
R4 5 0 {RNV}
R5 5 0 {RNV}
R6 3 4 1E9
R7 4 0 1E9
E3 1 2 3 4 1
.ends VNSE
*
.subckt CLAMP_AMP_LO VC+ VC- VIN COM VO+ VO-
.param G=1
GVo+ COM Vo+ Value = {V(VIN,COM)>V(VC+,COM) ? ((V(VIN,COM)-V(VC+,COM))*G) : 0}
GVo- COM Vo- Value = {V(VIN,COM)<V(VC-,COM) ? ((V(VC-,COM)-V(VIN,COM))*G) : 0}
.ends CLAMP_AMP_LO
*
.subckt VCCS_LIM_GR VC+ VC- IOUT+ IOUT-
.param Gain = 1
.param Ipos = 0.5
.param Ineg = -0.5
G1 IOUT+ IOUT- VALUE={min(max(Gain*V(VC+,VC-),Ineg),Ipos)}
.ends VCCS_LIM_GR
*
.subckt VCCS_LIM_CLAWp VC+ VC- IOUT+ IOUT-
G1 IOUT+ IOUT- TABLE {abs(V(VC+,VC-))} =
+(0, 1e-5)
+(7.1, 6.8e-4)
+(14.64, 1.54e-3)
+(25, 2.7e-3)
.ends VCCS_LIM_CLAWp
*
.subckt VCCS_LIM_ZO VC+ VC- IOUT+ IOUT-
.param Gain = 2e3
.param Ipos = 1e3
.param Ineg = -1.5e3
G1 IOUT+ IOUT- VALUE={min(max(Gain*V(VC+,VC-),Ineg),Ipos)}
.ends VCCS_LIM_ZO
*
`},
    };

    /**
     * The real op-amp that a value names.
     *
     * @param {String} value TL072, for example
     * @returns {Object|null} {name, about, lines, call}: call writes the end of the X line, from the nodes in the order of PINS
     */
    const find = (value) => {
        const name = String(value).trim().toUpperCase();
        if (!Object.prototype.hasOwnProperty.call(OPAMPS, name)) {
            return null;
        }
        const {subcircuit, about, order, text} = OPAMPS[name];
        return {name, about, lines: text.trim().split('\n').filter((line) => line.trim()),
            call: (nodes) => `${order.split(' ').map((pin) => nodes[PINS.indexOf(pin)]).join(' ')} ${subcircuit}`};
    };

    // The 555 timer. Pins: the number on the chip, the name, the place on the board, whether it can stay open. They are in the
    // order of the subcircuit.
    const TIMER = {
        name: 'UA555',
        pins: [[2, 'TRIG', -4, 2], [3, 'OUT', 4, 0, true], [4, 'RESET', 1, -4], [5, 'CONT', 1, 4, true], [6, 'THRES', -4, 0],
            [7, 'DISCH', -4, -2, true], [8, 'VCC', -1, -4], [1, 'GND', -1, 4]]
            .map(([number, name, x, y, optional]) => ({number, name, x, y, optional: Boolean(optional), input: name !== 'OUT',
                kind: 'analog'})),
        text: `
* TIMER 555
* CHANGED in filter_ngspice, 2026: ground is the pin GND instead of node 0.
* https://www.electro-tech-online.com/threads/spice-and-555-timer.5806/
.SUBCKT UA555  32 30 19 23 33 1  21 GND
*           TR O  R  F  TH D  V
*
* Taken from the Fairchild data book (1982) page 9-3
*SYM=UA555
*DWG=C:/SPICE/555/UA555.DWG
Q4 25 2 3 QP
Q5 GND 6 3 QP
Q6 6 6 8 QP
R1 9 21 4.7K
R2 3 21 830
R3 8 21 4.7K
Q7 2 33 5 QN
Q8 2 5 17 QN
Q9 6 4 17 QN
Q10 6 23 4 QN
Q11 12 20 10 QP
R4 10 21 1K
Q12 22 11 12 QP
Q13 14 13 12 QP
Q14 GND 32 11 QP
Q15 14 18 13 QP
R5 14 GND 100K
R6 22 GND 100K
R7 17 GND 10K
Q16 1 15 GND QN
Q17 15 19 31 QP
R8 18 23 5K
R9 18 GND 5K
R10 21 23 5K
Q18 27 20 21 QP
Q19 20 20 21 QP
R11 20 31 5K
D1 31 24 DA
Q20 24 25 GND QN
Q21 25 22 GND QN
Q22 27 24 GND QN
R12 25 27 4.7K
R13 21 29 6.8K
Q23 21 29 28 QN
Q24 29 27 16 QN
Q25 30 26 GND QN
Q26 21 28 30 QN
D2 30 29 DA
R14 16 15 100
R15 16 26 220
R16 16 GND 4.7K
R17 28 30 3.9K
Q3 2 2 9 QP
.MODEL DA D (RS=40 IS=1.0E-14 CJO=1PF)
.MODEL QP PNP (BF=20 BR=0.02 RC=4 RB=25 IS=1.0E-14 VA=50 NE=2)
+ CJE=12.4P VJE=1.1 MJE=.5 CJC=4.02P VJC=.3 MJC=.3 TF=229P TR=159N)
.MODEL QN NPN (IS=5.07F NF=1 BF=100 VAF=161 IKF=30M ISE=3.9P NE=2
+ BR=4 NR=1 VAR=16 IKR=45M RE=1.03 RB=4.12 RC=.412 XTB=1.5
+ CJE=12.4P VJE=1.1 MJE=.5 CJC=4.02P VJC=.3 MJC=.3 TF=229P TR=959P)
.ENDS
`,
    };

    // PWM controllers. The order of the pins is that of the chip and of the subcircuit; those in open can stay open.
    const CONTROLLERS = {
        TL494: {
            pins: '1IN+,1IN\u2212,FB,DTC,CT,RT,GND,C1,E1,E2,C2,VCC,OC,VREF,2IN\u2212,2IN+',
            open: 'FB C1 E1 E2 C2 VREF',
            text: `
* TL494 for filter_ngspice, 2026. Written for ngspice after a model of unknown origin (subcircuit TL494_5, comments in
* Russian): the same amplifiers, levels, dead time and outputs. New: CT has a real sawtooth, made by the current of RT, and
* there is no pin 17. The numbers of the nodes are the order of the pins of the chip.
.SUBCKT TL494 IN1 NIN1 FB DTC CT RT GND C1 E1 E2 C2 VCC OCT VREF NIN2 IN2
* Error amplifiers: gain 1e5, 2 mV of offset, 0.5 V/us.
BA1 GND A1 I=min(max(V(IN1,NIN1)-2m,-50m),50m)
RA1 A1 GND 100k
CA1 A1 GND 100n
DA1L VL A1 DGEN
DA1H A1 VH DGEN
BA2 GND A2 I=min(max(V(IN2,NIN2)-2m,-50m),50m)
RA2 A2 GND 100k
CA2 A2 GND 100n
DA2L VL A2 DGEN
DA2H A2 VH DGEN
VLOW VL GND 1.42
VHIGH VH GND 4.5
BMAX AM GND V=max(V(A1,GND),V(A2,GND))
DMAX AM FB DGEN
IFB FB GND 0.6m
* Supply current and references.
BSUP VCC GND I=pwl(max(V(VCC,GND),1),1,0,7,7.5m,40,9m)
BRT RT GND V=pwl(min(max(V(VCC,GND),1),6),1,0,6,3)
BREF VREF GND V=pwl(min(max(V(VCC,GND),1),6),1,0,6,5)
* Oscillator: 1.1 times the current of RT charges CT to 3 V, so the frequency is 1.1/(RT CT). It starts at time 0, because an
* oscillator has no operating point.
BCT GND CT I=time>0 ? min(max(0,-1.1*I(BRT)),(5-V(CT,GND))/100) : 0
RCT CT GND 100meg
BRES CT GND I=V(RES)*V(CT,GND)/10
* Comparisons as digital signals. LEV is the level that the sawtooth has to pass before an output conducts.
BLEV LEV GND V=V(FB,GND)<V(DTC,GND)+0.82 ? V(DTC,GND)+0.12 : V(FB,GND)-0.7
BON AON 0 V=V(CT,GND)-V(LEV,GND)
BHI AHI 0 V=V(CT,GND)-3
BLO ALO 0 V=30m-V(CT,GND)
BUV AUV 0 V=V(VCC,GND)-7
BOC AOC 0 V=V(OCT,GND)-2
* These switches do nothing, but ngspice makes its steps small near the threshold of a switch.
IW W 0 0
RW W 0 1k
SW1 W 0 AON 0 SWT
SW2 W 0 AHI 0 SWT
SW3 W 0 ALO 0 SWT
.model SWT SW(RON=1k ROFF=2k VT=0 VH=0)
AIN [AON AHI ALO AUV AOC] [DON DHI DLO DUV DOC] ADC
APU DONE PUP
ANHI DLO DLN INV1
ANDS [DHI DLN] DS ANDG
ARES DS DLO DONE NULL NULL DRES NULL LATCH
* The flip-flop changes at the end of each pulse. With the output control at VREF it lets the outputs take turns.
ANR DRES DNR INV1
ANDP [DON DUV DNR] DP ANDG
ANP DP DNP INV1
AFF FN DNP NULL NULL FQ FN TOGGLE
AB1 [DOC FQ] B1 NANDG
AB2 [DOC FN] B2 NANDG
AG1 [DP B1] G1 ANDG
AG2 [DP B2] G2 ANDG
ADO [G1 G2 DRES] [S1C S2C RES] DAC
* Outputs: transistors with free collector and emitter.
S1 C1 X1 S1C 0 SWO
S2 C2 X2 S2C 0 SWO
D1 X1 E1 DGEN
D2 X2 E2 DGEN
CO1 C1 GND 20p
CO2 C2 GND 20p
CO3 E1 GND 20p
CO4 E2 GND 20p
RO1 S1C 0 10k
RO2 S2C 0 10k
RO3 RES 0 10k
.model SWO SW(RON=10 ROFF=10meg VT=0.5 VH=0)
.model DGEN D(BV=500 CJO=2.5P IS=8N M=100M N=2 RS=400M TT=1N VJ=700M)
.model ADC adc_bridge(in_low=0 in_high=0 rise_delay=1n fall_delay=1n)
.model ANDG d_and(rise_delay=1n fall_delay=1n)
.model NANDG d_nand(rise_delay=1n fall_delay=1n)
.model INV1 d_inverter(rise_delay=1n fall_delay=1n)
.model PUP d_pullup
.model LATCH d_srlatch(ic=0 sr_delay=1n enable_delay=1n rise_delay=1n fall_delay=1n)
.model TOGGLE d_dff(ic=0 clk_delay=10n rise_delay=10n fall_delay=10n)
.model DAC dac_bridge(out_low=0 out_high=1 out_undef=0 t_rise=20n t_fall=20n)
.ENDS TL494
`},
        SG3525A: {
            pins: 'INV,NI,SYNC,OSC,CT,RT,DISCH,SS,COMP,SHDN,OUTA,GND,VC,OUTB,VIN,VREF',
            open: 'SYNC OSC SS COMP SHDN OUTA OUTB VREF',
            text: `
* SG3525A for filter_ngspice, 2026. Translated from an LTspice model of unknown origin to ngspice: its logic gates are XSPICE
* parts, its switches and ideal diodes are B sources. New: the ground is the pin GND, and outputs have 50 pF.
.SUBCKT SG3525A INV NI SYN OSC CT RT DCH SS CMP SHD OUA GND VC OUB VIN VRF
* Reference: 5.1 V, 80 mA at most. Supply current.
IREF GND VRF 80m
RREF VRF GND 170
BREF VRF GND I=max(0,V(VRF,GND)-5.075)
BSUP VIN GND I=pwl(max(V(VIN,GND),0),0,0,3,3.8m,7,19m,8,20m,40,24.1m)
BZVC VC GND I=max(0,(V(VC,GND)-40)*10)
* Undervoltage lockout and shutdown.
BUV UV GND V=2.775-2.325*tanh((V(VIN,GND)-7.25)*20)
RUV UV SDN 60k
RSD SHD SDN 5k
BSD SDN GND I=max(0,(V(SDN,GND)-1.2)/10)
QSS SS SDN QE QN
RQE QE GND 5k
BSS GND SS I=min(50u,(5.1-V(SS,GND))/500)
RSS SS GND 100meg
* Error amplifier.
RIN1 INV GND 1meg
RIN2 NI GND 1meg
RIN3 INV INX 1k
CIN NI INX 40p
BEA GND EA I=min(max(V(NI,INX)/700,-100u),100u)
REA EA GND 4meg
CEA EA GND 100p
RCMP EA CMP 30
BCL EA GND I=max(0,V(EA,GND)-5.8)+min(0,V(EA,GND)-0.2)
* Oscillator: the current of RT charges CT from 0.9 V to 3.2 V, then DCH discharges it.
VRT RT GND 3.64
* It starts at time 0, because an oscillator has no operating point.
BCT GND CT I=time>0 ? min(max(0,-I(VRT)),(5.1-V(CT,GND))/100) : 0
RCT CT GND 100meg
RSYN SYN GND 2k
BDCH DCH GND I=min(max(V(CKA)-2.05,0),1)*min(max((V(DCH,GND)-0.3)/50,0),50m)
BOSC OSX GND V=max(0,V(CKA)-1.6)
ROSC OSC OSX 250
* The comparisons, as digital signals.
BHI AHI 0 V=V(CT,GND)-3.2
BLO ALO 0 V=0.9-V(CT,GND)
BSY ASY 0 V=V(SYN,GND)-2
BPW APW 0 V=V(CT,GND)-min(V(EA,GND),V(SS,GND))
BSH ASH 0 V=V(SDN,GND)-0.634
* These switches do nothing, but ngspice makes its steps small near the threshold of a switch.
IW W 0 0
RW W 0 1k
SW1 W 0 AHI 0 SWT
SW2 W 0 ALO 0 SWT
SW3 W 0 APW 0 SWT
.model SWT SW(RON=1k ROFF=2k VT=0 VH=0)
AIN [AHI ALO ASY APW ASH] [DHI DLO DSY DPW DSH] ADC
* The clock is high while CT is discharged.
AORS [DHI DSY] DSX ORG
ANLO DLO DLN INV1
ANDS [DSX DLN] DS ANDG
APU DONE PUP
ALCK DS DLO DONE NULL NULL CK NULL LATCH
ACKB CK CKD CKBUF
* The pulse ends when CT passes the error voltage; the latch waits for the next clock.
AORP [DPW DSH] DPX ORG
ANCK CKD CKN INV1
ANDP [DPX CKN] DPS ANDG
ALPW DPS CKD DONE NULL NULL PWM NULL LATCH
AFF FN CKD NULL NULL FQ FN TOGGLE
AORA [PWM DSH CKD FQ] LA ORG
AORB [PWM DSH CKD FN] LB ORG
AINA LA HA INV1
AINB LB HB INV1
ADO1 [CK] [CKA] DACCK
ADO2 [HA LA HB LB] [GHA GLA GHB GLB] DACG
RCKA CKA 0 1k
* Outputs: totem poles.
BOHA VC OUA I=exp(-11.08*(1-min(max((V(GHA)-0.7)/4.2,0),1)))*min(max((V(VC,OUA)-1.1)/2.7,0),0.6)
BOLA OUA GND I=exp(-11.08*(1-min(max((V(GLA)-0.7)/4.2,0),1)))*
+ pwl(V(OUA,GND),-1,-1,0,0,0.1875,29.3m,1.75,98.4m,2.045,299.5m,4.045,908m)
BOHB VC OUB I=exp(-11.08*(1-min(max((V(GHB)-0.7)/4.2,0),1)))*min(max((V(VC,OUB)-1.1)/2.7,0),0.6)
BOLB OUB GND I=exp(-11.08*(1-min(max((V(GLB)-0.7)/4.2,0),1)))*
+ pwl(V(OUB,GND),-1,-1,0,0,0.1875,29.3m,1.75,98.4m,2.045,299.5m,4.045,908m)
COUA OUA GND 50p
COUB OUB GND 50p
ROUA OUA GND 175k
ROUB OUB GND 175k
.model QN NPN
.model ADC adc_bridge(in_low=0 in_high=0 rise_delay=1n fall_delay=1n)
.model ORG d_or(rise_delay=1n fall_delay=1n)
.model ANDG d_and(rise_delay=1n fall_delay=1n)
.model INV1 d_inverter(rise_delay=1n fall_delay=1n)
.model PUP d_pullup
.model LATCH d_srlatch(ic=0 sr_delay=1n enable_delay=1n rise_delay=1n fall_delay=1n)
.model CKBUF d_buffer(rise_delay=75n fall_delay=125n)
.model TOGGLE d_dff(ic=0 clk_delay=10n rise_delay=1n fall_delay=1n)
.model DACCK dac_bridge(out_low=0 out_high=5.1 out_undef=0 t_rise=150n t_fall=250n)
.model DACG dac_bridge(out_low=0 out_high=5.1 out_undef=0 t_rise=400n t_fall=400n)
.ENDS SG3525A
`},
    };

    /**
     * The PWM controller that a value names.
     *
     * @param {String} value TL494, for example
     * @returns {Object|null} {whole, pins, lines}
     */
    const findController = (value) => {
        const name = String(value).trim().toUpperCase();
        if (!Object.prototype.hasOwnProperty.call(CONTROLLERS, name)) {
            return null;
        }
        const {pins, open, text} = CONTROLLERS[name];
        // Pins 1 to 8 go down on the left, and 9 to 16 up on the right.
        return {whole: name, lines: text.trim().split('\n'), pins: pins.split(',').map((pin, i) => ({number: i + 1, name: pin,
            x: i < 8 ? -5 : 5, y: i < 8 ? i - 4 : 11 - i, optional: open.split(' ').includes(pin), input: true, kind: 'analog'}))};
    };

    /**
     * The timer that a value names.
     *
     * @param {String} value UA555
     * @returns {Object|null} {whole, pins, lines}
     */
    const findTimer = (value) => (String(value).trim().toUpperCase() === TIMER.name ?
        {whole: TIMER.name, pins: TIMER.pins, lines: TIMER.text.trim().split('\n')} : null);

    return {NAMES: Object.keys(OPAMPS), find, findTimer, findController, CONTROLLERS: Object.keys(CONTROLLERS)};
});
