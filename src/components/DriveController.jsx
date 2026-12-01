import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { getGroundHeight, TRACK_RADIUS } from '../driving/trackHeight.js';
import { SPEC } from '../buildHypercar.js';
import { soundEngine } from '../audio/soundEngine.js';

const _desiredPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();
const _currentLookAt = new THREE.Vector3(0, 0.72, 2.0);
const _carQuat = new THREE.Quaternion();
const _carEuler = new THREE.Euler(0, 0, 0, 'YXZ');

export default function DriveController({
  enabled,
  carAssemblyRef,
  driveStateRef,
  followLightRef,
  followLightTargetRef,
  rapierCarBodyRef,
  onTelemetry,
}) {
  const { camera } = useThree();
  const keysRef = useRef({
    forward: false,
    backward: false,
    left: false,
    right: false,
    handbrake: false,
  });

  const lastHudEmitRef = useRef(0);

  // Keyboard listener (WASD + Arrow Keys + Space + R reset)
  useEffect(() => {
    if (!enabled) {
      keysRef.current = { forward: false, backward: false, left: false, right: false, handbrake: false };
      return;
    }

    const resetCar = () => {
      const s = driveStateRef.current;
      s.x = 0;
      s.z = 0;
      s.heading = 0;
      s.speed = 0;
      s.steerAngle = 0;
      s.throttle = 0;
      s.braking = false;
      s.heaveY = 0;
      s.heaveVel = 0;
      s.pitch = 0;
      s.pitchVel = 0;
      s.roll = 0;
      s.rollVel = 0;
      s.wheelY = [SPEC.frontWheelR, SPEC.frontWheelR, SPEC.rearWheelR, SPEC.rearWheelR];
      s.wheelBounceVel = [0, 0, 0, 0];
    };

    const onKeyDown = (e) => {
      const code = e.code;
      if (
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'Space'
      ) {
        e.preventDefault();
      }
      if (code === 'KeyW' || code === 'ArrowUp') keysRef.current.forward = true;
      if (code === 'KeyS' || code === 'ArrowDown') keysRef.current.backward = true;
      if (code === 'KeyA' || code === 'ArrowLeft') keysRef.current.left = true;
      if (code === 'KeyD' || code === 'ArrowRight') keysRef.current.right = true;
      if (code === 'Space') keysRef.current.handbrake = true;
      if (code === 'KeyR') resetCar();
    };

    const onKeyUp = (e) => {
      const code = e.code;
      if (code === 'KeyW' || code === 'ArrowUp') keysRef.current.forward = false;
      if (code === 'KeyS' || code === 'ArrowDown') keysRef.current.backward = false;
      if (code === 'KeyA' || code === 'ArrowLeft') keysRef.current.left = false;
      if (code === 'KeyD' || code === 'ArrowRight') keysRef.current.right = false;
      if (code === 'Space') keysRef.current.handbrake = false;
    };

    const onBlur = () => {
      keysRef.current = { forward: false, backward: false, left: false, right: false, handbrake: false };
    };

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    // Initialize chase camera smoothly behind vehicle upon entering Drive Mode
    const s = driveStateRef.current;
    _currentLookAt.set(
      s.x + Math.sin(s.heading) * 2.2,
      0.72,
      s.z + Math.cos(s.heading) * 2.2
    );

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [enabled, driveStateRef]);

  // Reset vehicle cleanly back to studio origin when leaving Drive Mode
  useEffect(() => {
    const assembly = carAssemblyRef.current;
    if (!enabled && assembly) {
      const s = driveStateRef.current;
      s.x = 0;
      s.z = 0;
      s.heading = 0;
      s.speed = 0;
      s.steerAngle = 0;
      s.throttle = 0;
      s.braking = false;
      s.heaveY = 0;
      s.heaveVel = 0;
      s.pitch = 0;
      s.pitchVel = 0;
      s.roll = 0;
      s.rollVel = 0;
      s.wheelY = [SPEC.frontWheelR, SPEC.frontWheelR, SPEC.rearWheelR, SPEC.rearWheelR];
      s.wheelBounceVel = [0, 0, 0, 0];

      assembly.group.position.set(0, 0, 0);
      assembly.group.rotation.set(0, 0, 0);
      assembly.chassisGroup.position.set(0, 0, 0);
      assembly.chassisGroup.rotation.set(0, 0, 0);
      assembly.wheels.forEach((w) => {
        w.steerPivot.position.set(w.baseX, w.baseY, w.baseZ);
        w.steerPivot.rotation.set(0, 0, 0);
      });
      if (assembly.tailLedMat) {
        assembly.tailLedMat.emissiveIntensity = 4.8;
      }

      if (camera.isPerspectiveCamera && Math.abs(camera.fov - 35) > 0.1) {
        camera.fov = 35;
        camera.updateProjectionMatrix();
      }

      // Restore studio spotlight & Rapier collider to origin
      if (followLightRef?.current) {
        followLightRef.current.position.set(-4.2, 6.8, 3.6);
      }
      if (followLightTargetRef?.current) {
        followLightTargetRef.current.position.set(0, 0, 0);
      }
      if (rapierCarBodyRef?.current) {
        rapierCarBodyRef.current.setNextKinematicTranslation({ x: 0, y: 0, z: 0 });
        rapierCarBodyRef.current.setNextKinematicRotation({ x: 0, y: 0, z: 0, w: 1 });
      }
      soundEngine.stopDriveMotor();
    }
  }, [enabled, carAssemblyRef, driveStateRef, camera, followLightRef, followLightTargetRef, rapierCarBodyRef]);

  useFrame((state, rawDelta) => {
    if (!enabled) return;
    const assembly = carAssemblyRef.current;
    if (!assembly) return;

    const dt = Math.min(rawDelta, 0.04);
    const s = driveStateRef.current;
    const k = keysRef.current;

    // ------------------------------------------------------------------------
    // 1. WEIGHTY PROGRESSIVE LONGITUDINAL PHYSICS ("speed up slowly")
    // ------------------------------------------------------------------------
    const maxFwdSpeed = 65.0;  // ~145 mph
    const maxRevSpeed = -12.5; // ~28 mph

    const targetThrottle = k.forward ? 1 : 0;
    s.throttle += (targetThrottle - s.throttle) * Math.min(1, dt * 2.8);

    let longAccel = 0;
    let isBraking = false;

    if (k.handbrake) {
      isBraking = true;
      if (Math.abs(s.speed) > 0.15) {
        longAccel -= Math.sign(s.speed) * 21.0;
      } else {
        s.speed = 0;
      }
    } else if (k.forward) {
      if (s.speed < -0.4) {
        isBraking = true;
        longAccel += 16.0;
      } else {
        // Weighty progressive acceleration: ~0-30 mph in 2.5s, ~0-60 mph in 5.2s
        const speedRatio = Math.max(0, s.speed) / maxFwdSpeed;
        const torqueCurve = 5.6 * (1 - 0.58 * speedRatio * speedRatio);
        longAccel += s.throttle * torqueCurve;
      }
    } else if (k.backward) {
      if (s.speed > 0.5) {
        isBraking = true;
        longAccel -= 16.5;
      } else {
        const revRatio = Math.abs(Math.min(0, s.speed)) / Math.abs(maxRevSpeed);
        longAccel -= 3.6 * (1 - 0.55 * revRatio);
      }
    }

    // Natural rolling resistance + quadratic aerodynamic drag
    if (Math.abs(s.speed) > 0.02) {
      const aeroDrag = 0.00058 * s.speed * Math.abs(s.speed);
      const rollResist = Math.sign(s.speed) * 0.72;
      longAccel -= aeroDrag + rollResist;
    } else if (!k.forward && !k.backward) {
      s.speed = 0;
    }

    const prevSpeed = s.speed;
    s.speed = THREE.MathUtils.clamp(s.speed + longAccel * dt, maxRevSpeed, maxFwdSpeed);
    if (!k.forward && !k.backward && Math.sign(prevSpeed) !== Math.sign(s.speed)) {
      s.speed = 0;
    }
    s.braking = isBraking;

    // ------------------------------------------------------------------------
    // 2. FRONT-WHEEL STEERING & BICYCLE-MODEL YAW (+X = Driver Left, -X = Right)
    // ------------------------------------------------------------------------
    const absSpeed = Math.abs(s.speed);
    const steerInput = (k.left ? 1 : 0) - (k.right ? 1 : 0); // +1 = Left (+X), -1 = Right (-X)
    const speedFactor = THREE.MathUtils.clamp(absSpeed / 45.0, 0, 1);
    const maxSteerAngle = THREE.MathUtils.lerp(0.48, 0.14, speedFactor); // 27.5 deg -> 8 deg at high speed
    const targetSteer = steerInput * maxSteerAngle;
    const steerRate = steerInput !== 0 ? 2.7 : 4.2;
    s.steerAngle += (targetSteer - s.steerAngle) * Math.min(1, dt * steerRate);

    let yawRate = 0;
    if (absSpeed > 0.05) {
      yawRate = (s.speed / SPEC.wheelbase) * Math.tan(s.steerAngle);
      s.heading += yawRate * dt;
    }

    // Advance world position
    const sinH = Math.sin(s.heading);
    const cosH = Math.cos(s.heading);
    s.x += sinH * s.speed * dt;
    s.z += cosH * s.speed * dt;

    // Gentle circular boundary containment at R = TRACK_RADIUS - 3
    const distFromCenter = Math.hypot(s.x, s.z);
    const maxRadius = TRACK_RADIUS - 2.6;
    if (distFromCenter > maxRadius) {
      const nx = s.x / distFromCenter;
      const nz = s.z / distFromCenter;
      s.x = nx * maxRadius;
      s.z = nz * maxRadius;
      const radialSpeed = s.speed * (sinH * nx + cosH * nz);
      if (radialSpeed > 0) {
        s.speed *= -0.32;
      }
    }

    // ------------------------------------------------------------------------
    // 3. 4-WHEEL INDEPENDENT SPRING-DAMPER SUSPENSION OVER BUMPS
    // ------------------------------------------------------------------------
    const wheelOffsets = [0, 0, 0, 0]; // vertical displacement above rest height
    const subSteps = 2;
    const subDt = dt / subSteps;

    for (let step = 0; step < subSteps; step++) {
      for (let i = 0; i < assembly.wheels.length; i++) {
        const w = assembly.wheels[i];
        // Exact world position of this wheel's contact patch
        const wx = s.x + w.baseX * cosH + w.baseZ * sinH;
        const wz = s.z - w.baseX * sinH + w.baseZ * cosH;

        const groundY = getGroundHeight(wx, wz);
        const surfaceHubY = groundY + w.radius;

        let wy = s.wheelY[i];
        let wv = s.wheelBounceVel[i];

        // Independent unsprung wheel spring-damper pulling toward chassis rest + road surface
        const restY = w.baseY + s.heaveY;
        const springForce = (restY - wy) * 62.0 - wv * 10.5 - 6.5;
        wv += springForce * subDt;
        wy += wv * subDt;

        // Hard upward road contact: tire climbs the bump and receives upward kick velocity!
        if (wy < surfaceHubY) {
          const climbSpeed = (surfaceHubY - wy) / subDt;
          wy = surfaceHubY;
          // Impart realistic bounce energy when hitting a bump at speed
          const kick = Math.min(climbSpeed * 0.42, 3.2);
          if (kick > 0.65 && step === 0) {
            soundEngine.playBump(kick);
          }
          wv = Math.max(wv, kick);
        }

        // Clamp travel relative to rest position for clean fender clearance
        const maxDroop = Math.max(surfaceHubY, w.baseY + s.heaveY - 0.08);
        const maxCompress = w.baseY + s.heaveY + 0.16;
        if (wy > maxCompress) {
          wy = maxCompress;
          if (wv > 0) wv *= 0.25;
        } else if (wy < maxDroop) {
          wy = maxDroop;
        }

        s.wheelY[i] = wy;
        s.wheelBounceVel[i] = wv;
        wheelOffsets[i] = wy - w.baseY;
      }

      // Sprung chassis 3-DOF dynamics driven by the 4 independent wheel forces
      const avgWheelLift = (wheelOffsets[0] + wheelOffsets[1] + wheelOffsets[2] + wheelOffsets[3]) * 0.25;
      const heaveAcc = (avgWheelLift - s.heaveY) * 58.0 - s.heaveVel * 9.2;
      s.heaveVel += heaveAcc * subDt;
      s.heaveY = THREE.MathUtils.clamp(s.heaveY + s.heaveVel * subDt, -0.06, 0.34);

      // Pitch: front vs rear wheel lift + acceleration squat + brake dive
      const frontAvg = (wheelOffsets[0] + wheelOffsets[1]) * 0.5;
      const rearAvg = (wheelOffsets[2] + wheelOffsets[3]) * 0.5;
      const terrainPitch = -(frontAvg - rearAvg) / SPEC.wheelbase; // nose up = negative rotX
      const accelPitch = THREE.MathUtils.clamp(-longAccel * 0.0028, -0.038, 0.042);
      const targetPitch = terrainPitch * 0.85 + accelPitch;
      const pitchAcc = (targetPitch - s.pitch) * 48.0 - s.pitchVel * 8.5;
      s.pitchVel += pitchAcc * subDt;
      s.pitch = THREE.MathUtils.clamp(s.pitch + s.pitchVel * subDt, -0.14, 0.14);

      // Roll: left vs right wheel lift + cornering lateral G body roll
      // Note: baseX < 0 is driver-right (FL is index 0, FR is index 1, RL is 2, RR is 3)
      const rightAvg = (wheelOffsets[0] + wheelOffsets[2]) * 0.5; // baseX < 0
      const leftAvg = (wheelOffsets[1] + wheelOffsets[3]) * 0.5;  // baseX > 0
      const terrainRoll = (leftAvg - rightAvg) / (SPEC.frontTrackX * 2.0);
      const lateralG = s.speed * yawRate; // positive when turning left
      const cornerRoll = THREE.MathUtils.clamp(lateralG * 0.0055, -0.055, 0.055);
      const targetRoll = terrainRoll * 0.9 + cornerRoll;
      const rollAcc = (targetRoll - s.roll) * 54.0 - s.rollVel * 8.8;
      s.rollVel += rollAcc * subDt;
      s.roll = THREE.MathUtils.clamp(s.roll + s.rollVel * subDt, -0.16, 0.16);
    }

    // ------------------------------------------------------------------------
    // 4. APPLY TRANSFORMS TO CHASSIS, WHEELS, BRAKE LIGHTS & RAPIER COLLIDER
    // ------------------------------------------------------------------------
    assembly.group.position.set(s.x, 0, s.z);
    assembly.group.rotation.set(0, s.heading, 0);

    assembly.chassisGroup.position.set(0, s.heaveY, 0);
    assembly.chassisGroup.rotation.set(s.pitch, 0, s.roll);

    for (let i = 0; i < assembly.wheels.length; i++) {
      const w = assembly.wheels[i];
      w.steerPivot.position.set(w.baseX, s.wheelY[i], w.baseZ);

      // Front-wheel Ackermann steering
      if (w.isFront) {
        let wheelSteer = s.steerAngle;
        if (s.steerAngle > 0.005) {
          // Turning toward +X: baseX > 0 is inner wheel
          wheelSteer = w.baseX > 0 ? s.steerAngle * 1.12 : s.steerAngle * 0.90;
        } else if (s.steerAngle < -0.005) {
          // Turning toward -X: baseX < 0 is inner wheel
          wheelSteer = w.baseX < 0 ? s.steerAngle * 1.12 : s.steerAngle * 0.90;
        }
        w.steerPivot.rotation.y = wheelSteer;
      }

      // Realistic rolling rotation proportional to distance traveled
      w.spinGroup.rotation.x += (s.speed * dt) / w.radius;
    }

    // Spin rear diffuser turbine fans faster as vehicle accelerates
    const fanSpeed = 2.4 + absSpeed * 0.85;
    for (let i = 0; i < assembly.fanRotors.length; i++) {
      assembly.fanRotors[i].rotation.z += dt * (i % 2 === 0 ? fanSpeed : -fanSpeed);
    }

    // Brighten brake lights when braking or holding handbrake
    if (assembly.tailLedMat) {
      const targetEmissive = isBraking ? 8.5 : 4.8;
      assembly.tailLedMat.emissiveIntensity +=
        (targetEmissive - assembly.tailLedMat.emissiveIntensity) * Math.min(1, dt * 14);
    }

    // Sync Rapier kinematic car collider so dynamic physics objects bounce off the moving car
    if (rapierCarBodyRef?.current) {
      _carEuler.set(s.pitch, s.heading, s.roll, 'YXZ');
      _carQuat.setFromEuler(_carEuler);
      rapierCarBodyRef.current.setNextKinematicTranslation({ x: s.x, y: s.heaveY, z: s.z });
      rapierCarBodyRef.current.setNextKinematicRotation({
        x: _carQuat.x,
        y: _carQuat.y,
        z: _carQuat.z,
        w: _carQuat.w,
      });
    }

    // Keep main studio key spotlight centered over the moving car so shadows stay razor-sharp
    if (followLightRef?.current) {
      followLightRef.current.position.set(s.x - 4.2, 6.8 + s.heaveY, s.z + 3.6);
    }
    if (followLightTargetRef?.current) {
      followLightTargetRef.current.position.set(s.x, s.heaveY, s.z);
    }

    // ------------------------------------------------------------------------
    // 5. SMOOTH BEHIND-THE-VEHICLE CHASE CAMERA
    // ------------------------------------------------------------------------
    const camDist = 6.45 + THREE.MathUtils.clamp(absSpeed / 58, 0, 1) * 1.05;
    const camHeight = 2.02 + s.heaveY * 0.45;
    _desiredPos.set(s.x - sinH * camDist, camHeight, s.z - cosH * camDist);
    _desiredTarget.set(s.x + sinH * 2.6, 0.58 + s.heaveY * 0.45, s.z + cosH * 2.6);

    const posAlpha = 1 - Math.exp(-7.2 * dt);
    const lookAlpha = 1 - Math.exp(-10.5 * dt);
    camera.position.lerp(_desiredPos, posAlpha);
    _currentLookAt.lerp(_desiredTarget, lookAlpha);
    camera.lookAt(_currentLookAt);

    if (camera.isPerspectiveCamera) {
      const targetFov = THREE.MathUtils.lerp(38, 51, THREE.MathUtils.clamp(absSpeed / 55, 0, 1));
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 1 - Math.exp(-5 * dt));
        camera.updateProjectionMatrix();
      }
    }

    // Live 3-layer real recorded sports car engine + 6-speed sequential gearbox audio
    const { gear: seqGear, rpmNorm } = soundEngine.updateDriveMotor(true, s.speed, s.throttle, isBraking);

    // Emit HUD speed (MPH), live 6-speed gear & RPM bar telemetry at ~20 Hz
    const now = state.clock.elapsedTime;
    if (onTelemetry && now - lastHudEmitRef.current > 0.05) {
      lastHudEmitRef.current = now;
      const mph = Math.round(absSpeed * 2.23694);
      const gear = isBraking
        ? 'BRK'
        : s.speed < -0.3
          ? 'R'
          : s.speed > 0.3
            ? `${seqGear}`
            : 'P';
      onTelemetry({ mph, gear, rpmNorm });
    }
  });

  return null;
}
